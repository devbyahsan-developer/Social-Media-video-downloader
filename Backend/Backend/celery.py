import os
from celery import Celery
from celery.schedules import crontab

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "Backend.settings")

app = Celery("Backend")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()

app.conf.beat_schedule = {
    "cleanup-download-files-daily": {
        "task": "api.tasks.cleanup_download_files",
        "schedule": crontab(hour=0, minute=0),  # every day at midnight
    },
    "cleanup-old-files-every-7-days": {
        "task": "api.tasks.cleanup_old_videos",
        "schedule": crontab(hour=0, minute=0),  # runs every midnight
    },
      
}
