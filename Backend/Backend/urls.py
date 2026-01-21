from django.contrib import admin
from django.urls import path, include
from api import views
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter

# router = DefaultRouter()
# router.register(r'profile', views.ProfileView, basename='profile')

urlpatterns = [
    # User Authentication URLs
    path("reg/", views.UserRegistration.as_view()),
    path("login/", views.LoginView.as_view()),
    path("passchange/", views.PassChangeView.as_view()),
    path("password-reset/", views.PasswordResetRequestView.as_view()),
    path(
        "password-reset-confirm/<str:uid>/<str:token>/",
        views.PasswordResetConfirmView.as_view(),
    ),
    path("profile/", views.ProfileView.as_view()),

    # Admin
    path("admin/", admin.site.urls),

    # Video Download URLs
    path("download/", views.DownloadVideo.as_view()),
    path("resolutions/", views.FetchResolutions.as_view()),
    path("download/status/<str:task_id>/", views.DownloadStatus.as_view()),
    path("download/file/<path:filename>", views.DownloadFile.as_view()),

    # User Videos
    path("my-videos/", views.UserVideos.as_view(), name="my-videos"),
    path("my-videos/<int:pk>/delete/", views.UserVideos.as_view(), name="delete-video"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
