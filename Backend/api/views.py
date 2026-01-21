
import logging
import re
import os
from pathlib import Path
import urllib.parse
import yt_dlp

from django.conf import settings
from django.http import FileResponse, Http404, HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework import status
from django.contrib.auth import authenticate 
from celery.result import AsyncResult

from .models import User, Video
from .tasks import download_video_task
from .serializers import (
    UserRegistrationSerializer, LoginSerializer, VideoSerializer,
    UserSerializer, PasswordChangeSerializer,
    PasswordResetConfirmSerializer, PasswordResetRequestSerializer
)
from .throttle import VideoDownloadAnonThrottle
from .token import get_tokens_for_user


logger = logging.getLogger("app.downloader")
from django.contrib.auth import get_user_model

User = get_user_model()

# USER REGISTRATION
class UserRegistration(APIView):
    def post(self, request):
        serializer = UserRegistrationSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()
            return Response(
                {
                    "data": {
                        "id": user.id,
                        "name": user.name,
                        "email": user.email,
                    },
                    "msg": "Registration successful"
                },
                status=status.HTTP_201_CREATED
            )

        return Response({"error": serializer.errors}, status=status.HTTP_400_BAD_REQUEST)


# LOGIN
class LoginView(APIView):
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data.get("email")
        password = serializer.validated_data.get("password")

        user = authenticate(email=email, password=password)
        if user:
            token = get_tokens_for_user(user)
            return Response({
                "token": token,
                "email": user.email,
                "name": user.name,
                "msg": "Successfully logged in"
            })

        return Response({"error": "Email or password is incorrect"}, status=status.HTTP_400_BAD_REQUEST)


# PROFILE VIEW
class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def put(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)

        if serializer.is_valid():
            serializer.save()
            return Response({"msg": "Profile updated", "data": serializer.data})

        return Response(serializer.errors, status=400)

    def delete(self, request):
        request.user.delete()
        return Response({"msg": "Profile deleted"})


# PASSWORD CHANGE
class PassChangeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PasswordChangeSerializer(data=request.data, context={"request": request})

        if serializer.is_valid():
            serializer.save()
            return Response({"msg": "Password changed successfully"}, status=200)

        return Response({"error": serializer.errors}, status=400)



class PasswordResetRequestView(APIView):
    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data, context={"request": request})

        if serializer.is_valid():
            serializer.save()
            return Response({"msg": "Reset link successfully sent"}, status=200)

        return Response(serializer.errors, status=400)



class PasswordResetConfirmView(APIView):
    def post(self, request, uid, token):
        serializer = PasswordResetConfirmSerializer(
            data=request.data,
            context={"uid": uid, "token": token}
        )

        if serializer.is_valid():
            return Response({"message": "Password reset successfully!"}, status=200)

        return Response(serializer.errors, status=400)

def is_supported_platform(url: str) -> bool:
    url = url.lower()
    return any(
        platform in url
        for platform in [
            "youtube.com",
            "youtu.be",
            "facebook.com",
            "tiktok.com",
            "x.com",
            "twitter.com",
        ]
    )


class FetchResolutions(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        url = request.data.get("url")
        
        if not url:
            return Response({"error": "URL required"}, status=400)

        #  PLATFORM VALIDATION (MISSING)
        if not is_supported_platform(url):
            return Response(
                {
                    "error": (
                        "Invalid video link. Please enter a valid "
                        "YouTube, Facebook, TikTok, or X (Twitter) link."
                    )
                },
                status=400,
            )

        try:
            ydl_opts = {"quiet": True, "noplaylist": True}

            # TikTok watermark handling
            if "tiktok.com" in url.lower():
                ydl_opts["extractor_args"] = {"tiktok": {"watermark": True}}

            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(url, download=False)

            if "entries" in info:
                info = info["entries"][0]

            formats = info.get("formats", [])
            video_formats = [
                f for f in formats
                if f.get("vcodec") != "none" and f.get("height")
            ]

            resolutions = sorted(
                {f.get("height") for f in video_formats if f.get("height")},
                reverse=True
            )

            return Response({
                "title": info.get("title"),
                "available_resolutions": [f"{r}p" for r in resolutions],
                "thumbnail": info.get("thumbnail"),
                "platform": info.get("extractor", "unknown"),
                "has_watermark_option": "tiktok" in info.get("extractor", "").lower(),
            })

        except yt_dlp.utils.DownloadError as e:
            logger.error(f"DownloadError: {str(e)}")
            return Response({"error": "Invalid URL or unsupported platform"}, status=400)

        except Exception as e:
            logger.exception("Unexpected error in FetchResolutions")
            return Response({"error": "Cannot fetch video info"}, status=500)



class DownloadVideo(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [VideoDownloadAnonThrottle]

    def post(self, request):
        url = request.data.get("url")
        resolution = request.data.get("resolution")
        watermark = request.data.get("watermark", False)

        if not url or not resolution:
            return Response({"error": "URL and resolution required"}, status=400)

        try:
            task = download_video_task.delay(url, resolution, watermark)

            return Response({
                "task_id": task.id,
                "status": "QUEUED",
                "message": "Download started successfully. Check status using the task ID."
            })

        except Exception as e:
            logger.error(f"Failed to start download: {str(e)}")
            return Response({"error": str(e)}, status=500)
    
   
class DownloadFile(APIView):
    def get(self, request, filename):
        try:
            # Decode URL-encoded filename
            decoded_filename = urllib.parse.unquote(filename)

            # Prevent path traversal
            safe_filename = os.path.basename(decoded_filename)

            # Remove invalid characters
            safe_filename = re.sub(r'[<>:"/\\|?*]', '', safe_filename)
            safe_filename = re.sub(r'[\x00-\x1f\x7f]', '', safe_filename)

            downloads_dir = Path(settings.MEDIA_ROOT) / "downloads"
            path = downloads_dir / safe_filename

            # If exact file not found → try matching similar name
            if not path.exists():
                stem = Path(safe_filename).stem
                matches = list(downloads_dir.glob(f"*{stem}*"))

                if matches:
                    path = matches[0]
                    safe_filename = path.name
                else:
                    raise Http404("File not found")

            if not path.is_file():
                raise Http404("Invalid file path")

            file_handle = open(path, "rb")

            # Force Download
            response = FileResponse(
                file_handle,
                as_attachment=True,
                filename=safe_filename,
                content_type="application/octet-stream"  # ALWAYS force download
            )

            # VERY IMPORTANT → prevents video from playing in browser
            response["Content-Disposition"] = f'attachment; filename="{safe_filename}"'

            # CORS (if frontend is localhost:5173)
            response["Access-Control-Allow-Origin"] = "http://localhost:5173"
            response["Access-Control-Allow-Credentials"] = "true"

            return response

        except Http404:
            raise

        except Exception as e:
            logger.exception("Error while downloading file")
            return Response({"error": "Failed to download file"}, status=500)





class DownloadStatus(APIView):
    permission_classes = [AllowAny]

    def get(self, request, task_id):
        try:
            res = AsyncResult(task_id)
            state = res.state

            # Pending states
            if state in ("PENDING", "RECEIVED", "STARTED", "PROGRESS"):
                meta = res.info if isinstance(res.info, dict) else {}
                return Response({
                    "state": state,
                    "progress": meta.get("progress", 0),
                    "message": meta.get("message", "Processing..."),
                })

            # Success
            if state == "SUCCESS":
                result = res.get()

                if isinstance(result, dict) and result.get("status") == "failed":
                    return Response({
                        "state": "FAILURE",
                        "error": result.get("error", "Download failed")
                    }, status=400)

                filename = result.get("filename")
                title = result.get("title", "Untitled")

                if not filename:
                    logger.error(f"Missing filename for task {task_id}")
                    return Response({"state": "FAILURE", "error": "Missing filename"}, status=400)

                # Build the CORRECT download URL using reverse or direct URL
                # This should point to the DownloadFile endpoint
                download_url = request.build_absolute_uri(
                    f"/download/file/{filename}"
                )
                
                # Also keep the original file_url for reference
                file_url = f"{settings.MEDIA_URL}downloads/{filename}"

                # Save video only for logged-in users
                if request.user.is_authenticated:
                    Video.objects.create(
                        user=request.user,
                        title=title,
                        filename=filename,
                        file_url=file_url,
                        download_url=download_url,  # Save the download URL too
                        resolution=result.get("resolution"),
                        thumbnail=result.get("thumbnail"),
                        original_url=result.get("original_url"),
                        created_at=timezone.now(),
                    )

                return Response({
                    "state": "SUCCESS",
                    "title": title,
                    "filename": filename,
                    "file_url": file_url,  # The media URL 
                    "download_url": download_url,  # The download endpoint URL
                    "resolution": result.get("resolution"),
                    "platform": result.get("platform"),
                })

            # Failure
            logger.error(f"Task {task_id} failed: {res.info}")
            return Response({"state": "FAILURE", "error": str(res.info)}, status=400)

        except Exception as e:
            logger.exception("Error fetching download status")
            return Response({"error": str(e)}, status=500)

class UserVideos(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        videos = Video.objects.filter(user=request.user)
        return Response(VideoSerializer(videos, many=True).data)

    def delete(self, request, pk=None):
        if pk is None:
            return Response({"error": "Video ID required"}, status=400)

        video = get_object_or_404(Video, pk=pk, user=request.user)
        video.delete()

        return Response({"message": "Video deleted successfully"}, status=204)

