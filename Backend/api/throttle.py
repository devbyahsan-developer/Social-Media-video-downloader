from rest_framework.throttling import AnonRateThrottle
from rest_framework.exceptions import Throttled


class VideoDownloadAnonThrottle(AnonRateThrottle):
    scope = "video_download_anon"

    def throttle_failure(self):
        # 🔥 PASS WAIT EXPLICITLY
        raise Throttled(
            detail=(
                "You have reached your daily limit of  video downloads. "
                "Please log in or try again later."
            ),
            wait=self.wait(), 
        )
