from rest_framework.views import exception_handler
from rest_framework.exceptions import Throttled

def format_seconds(seconds: int):
    hours = seconds // 3600
    minutes = (seconds % 3600) // 60
    seconds = seconds % 60
    return f"{hours}h {minutes}m {seconds}s"

def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if isinstance(exc, Throttled) and response is not None:
        wait_seconds = int(exc.wait or 0)  
        countdown = format_seconds(wait_seconds)

        response.data = {
            "success": False,
            "message": (
                "You’ve reached your daily download limit,first login to download other videos or "
                f"Try again in {countdown}."
            ),
            "retry_after_seconds": wait_seconds,
            "countdown": countdown,
        }

    return response
