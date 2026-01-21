from django.db import models
from django.contrib.auth.models import BaseUserManager, AbstractBaseUser


class UserManager(BaseUserManager):
    def create_user(self, email, name, password=None):
        """Create and return a regular user."""
        if not email:
            raise ValueError("Users must have an email address")

        user = self.model(
            email=self.normalize_email(email),
            name=name,
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, name, password=None, password2=None):
        """Create and return a superuser."""
        user = self.create_user(
            email=email,
            name=name,
            password=password,
        )
        user.is_admin = True
        user.save(using=self._db)
        return user


class User(AbstractBaseUser):
    email = models.EmailField(
        verbose_name="email address",
        max_length=255,
        unique=True,
    )
    name = models.CharField(max_length=70)
    is_active = models.BooleanField(default=True)
    is_admin = models.BooleanField(default=False)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["name"]

    def __str__(self):
        return self.email

    def has_perm(self, perm, obj=None):
        """User permissions."""
        return self.is_admin

    def has_module_perms(self, app_label):
        """Module permission."""
        return True

    @property
    def is_staff(self):
        """Admins are staff."""
        return self.is_admin


class Video(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="videos"
    )
    title = models.CharField(max_length=1000)
    filename = models.CharField(max_length=1000)

    file_url = models.URLField(max_length=1000, blank=True, null=True)

    download_url = models.URLField(max_length=1500, blank=True, null=True)

    resolution = models.CharField(max_length=200, blank=True, null=True)
    thumbnail = models.URLField(max_length=1000, blank=True, null=True)
    original_url = models.URLField(blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)

    def __str__(self):
        return f"{self.title} - {self.user.email}"


   