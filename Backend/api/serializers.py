from rest_framework import serializers
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.core.mail import send_mail
from django.conf import settings

from .models import User, Video


# USER REGISTRATION SERIALIZER
class UserRegistrationSerializer(serializers.ModelSerializer):
    password2 = serializers.CharField(
        style={'input_type': 'password'},
        write_only=True
    )

    class Meta:
        model = User
        fields = ['name', 'email', 'password', 'password2']
        extra_kwargs = {
            'password': {'write_only': True}
        }

    def validate(self, attrs):
        if attrs.get('password') != attrs.get('password2'):
            raise serializers.ValidationError({"password2": "Password and Confirm Password doesn't match"})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password2')
        return User.objects.create_user(**validated_data)



class LoginSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(max_length=70)

    class Meta:
        model = User
        fields = ['email', 'password']


# USER SERIALIZER
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "name", "email"]


# PASSWORD CHANGE SERIALIZER
class PasswordChangeSerializer(serializers.Serializer):
    old_password = serializers.CharField(max_length=70, style={'input_type': 'password'}, write_only=True)
    password = serializers.CharField(max_length=70, style={'input_type': 'password'}, write_only=True)
    password2 = serializers.CharField(max_length=70, style={'input_type': 'password'}, write_only=True)

    class Meta:
        fields = ['password', 'password2']

    def validate(self, attrs):
        user = self.context['request'].user
        old_password = attrs.get('old_password')
        password = attrs.get('password')
        password2 = attrs.get('password2')

        if not user.check_password(old_password):
            raise serializers.ValidationError({"old_password": "Old password is not correct"})

        if old_password == password:
            raise serializers.ValidationError({"new_password": "New password cannot be the same as old password."})

        if password != password2:
            raise serializers.ValidationError("Password and Confirm Password do not match!")

        return attrs

    def save(self, **kwargs):
        user = self.context['request'].user
        user.set_password(self.validated_data['password'])
        user.save()
        return user


# PASSWORD RESET REQUEST SERIALIZER
class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        if not User.objects.filter(email=value).exists():
            raise serializers.ValidationError("User with this email does not exist.")
        return value

    def save(self):
        request = self.context.get('request')
        email = self.validated_data['email']
        user = User.objects.get(email=email)

        token = PasswordResetTokenGenerator().make_token(user)
        uid = urlsafe_base64_encode(force_bytes(user.pk))

        reset_link = f"http://localhost:5173/password-reset-confirm/{uid}/{token}/"

        

        send_mail(
            subject="Password Reset Request",
            message=f"Click the link to reset your password: {reset_link}",
            from_email=settings.EMAIL_HOST_USER,
            recipient_list=[user.email],
            fail_silently=False,
        )

        return {"message": "Password reset link sent!", "reset_link": reset_link}



class PasswordResetConfirmSerializer(serializers.Serializer):
    new_password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        uid = self.context.get("uid")
        token = self.context.get("token")

        new_password = attrs.get("new_password")
        confirm_password = attrs.get("confirm_password")

        if new_password != confirm_password:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})

        try:
            uid = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            raise serializers.ValidationError({"uid": "Invalid UID."})

        if not PasswordResetTokenGenerator().check_token(user, token):
            raise serializers.ValidationError({"token": "Invalid or expired token."})

        user.set_password(new_password)
        user.save()

        attrs['user'] = user
        return attrs


class VideoSerializer(serializers.ModelSerializer):
    date = serializers.SerializerMethodField()
    format = serializers.SerializerMethodField()

    class Meta:
        model = Video
        fields = [
            "id", "title", "filename", "file_url", "resolution",
            "thumbnail", "original_url", "date", "format",
        ]

    def get_date(self, obj):
        return obj.created_at.strftime("%Y-%m-%d")

    def get_format(self, obj):
        return f"MP4 {obj.resolution}" if obj.resolution else "Unknown Format"
