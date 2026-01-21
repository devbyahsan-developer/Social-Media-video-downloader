



import re
import yt_dlp
import logging
from datetime import datetime, timedelta
from pathlib import Path

from celery import shared_task
from django.conf import settings
from django.utils import timezone
from.models import Video
logger = logging.getLogger("app.downloader")



def clean_filename(title: str):
    """
    Returns a safe, clean filename max 80 characters.
    Strips emoji, symbols, and invalid filesystem chars.
    """
    if not title:
        return "video"

    title = re.sub(r'[<>:"/\\|?*]', '', title)

    title = re.sub(r"[^a-zA-Z0-9()\[\] _.-]", "", title)

    # Normalize spaces
    title = re.sub(r"\s+", " ", title).strip()

    # Limit to 80 chars
    return title[:80] if len(title) > 80 else title



def get_latest_chrome_impersonate_target():
    chrome_targets = [
        "Chrome-133 Macos-15",
        "Chrome-131 Macos-14",
        "Chrome-124 Macos-14",
        "Chrome-120 Macos-14",
        "Chrome-116 Windows-10",
        "Chrome-110 Windows-10",
    ]
    return chrome_targets[0]



@shared_task(bind=True)
def download_video_task(self, url, resolution, watermark=False):
    try:
        downloads_dir = Path(settings.MEDIA_ROOT) / "downloads"
        downloads_dir.mkdir(parents=True, exist_ok=True)

        resolution_value = resolution.replace("p", "") if resolution else "720"
        lower_url = url.lower()
        chrome_target = get_latest_chrome_impersonate_target()

        
        ydl_opts = {
            "quiet": True,
            "noplaylist": True,
            "merge_output_format": "mp4",
            "progress_hooks": [
                lambda d: self.update_state(
                    state="PROGRESS",
                    meta={
                        "progress": (
                            d.get("downloaded_bytes", 0)
                            / d.get("total_bytes", 1)
                            * 100
                        )
                        if d.get("total_bytes")
                        else 0,
                        "message": d.get("status", "downloading"),
                    },
                )
            ],
        }

        
        if "youtube.com" in lower_url or "youtu.be" in lower_url:
            ydl_opts["format"] = (
                f"bestvideo[height<={resolution_value}][ext=mp4]+bestaudio[ext=m4a]"
                f"/best[height<={resolution_value}][ext=mp4]"
            )

        elif "facebook.com" in lower_url:
            ydl_opts["format"] = (
                f"best[height<={resolution_value}][ext=mp4]/best"
            )

        elif "tiktok.com" in lower_url:
            ydl_opts["extractor_args"] = {"tiktok": {"watermark": [watermark]}}
            ydl_opts["format"] = "best[ext=mp4]/best"

        elif "x.com" in lower_url or "twitter.com" in lower_url:
            ydl_opts["format"] = "bestvideo+bestaudio/best"

        else:
            return {
                "status": "failed",
                "error": "Unsupported platform. Use YouTube, Facebook, TikTok, X/Twitter.",
            }

        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)  # get metadata first
            title = clean_filename(info.get("title", "video"))
            video_id = info.get("id", "vid")

            # Final safe filename
            output_filename = f"{title}_{video_id}.mp4"

            ydl_opts["outtmpl"] = str(downloads_dir / output_filename)

            # Re-create ydl with filename template applied
            ydl = yt_dlp.YoutubeDL(ydl_opts)
            info = ydl.extract_info(url, download=True)

        return {
            "status": "completed",
            "filename": output_filename,
            "file_url": f"{settings.MEDIA_URL}downloads/{output_filename}",
            "title": info.get("title", "Untitled"),
            "resolution": info.get("height"),
            "thumbnail": info.get("thumbnail"),
            "platform": info.get("extractor"),
            "original_url": url,
        }

    except yt_dlp.utils.DownloadError as e:
        logger.error(f"DownloadError: {str(e)}")
        return {"status": "failed", "error": "Invalid video URL or download blocked."}

    except Exception:
        logger.exception("Unexpected error during video download")
        return {"status": "failed", "error": "Unexpected server error occurred."}

@shared_task
def cleanup_download_files():
    """
    Deletes files from MEDIA/downloads after 1 day
    """
    downloads_dir = Path(settings.MEDIA_ROOT) / "downloads"
    if not downloads_dir.exists():
        return "Downloads folder not found"

    expiry_time = timezone.now() - timedelta(days=1)
    deleted = 0

    for file in downloads_dir.glob("*.mp4"):
        try:
            file_mtime = timezone.make_aware(
                timezone.datetime.fromtimestamp(file.stat().st_mtime)
            )

            if file_mtime < expiry_time:
                file.unlink()
                deleted += 1
        except Exception as e:
            logger.error(f"Failed deleting file {file.name}: {e}")

    return f"Deleted {deleted} expired media files"

# CLEANUP OLD VIDEOS
@shared_task
def cleanup_old_videos():
    expiry_date = timezone.now() - timedelta(days=7)

    old_videos = Video.objects.filter(created_at__lt=expiry_date)

    old_videos.delete()  

   
