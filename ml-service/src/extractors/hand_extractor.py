"""
Module B — Landmark Extraction
Uses MediaPipe Tasks API (v0.10+) to extract 21 hand landmarks from an image or frame.
"""
import os
import urllib.request
import numpy as np
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision as mp_vision

# ─── Model asset download ─────────────────────────────────────────────────────
_MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "weights")
_MODEL_PATH = os.path.join(_MODEL_DIR, "hand_landmarker.task")
_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"


def _ensure_model():
    os.makedirs(_MODEL_DIR, exist_ok=True)
    if not os.path.exists(_MODEL_PATH):
        print(f"Downloading MediaPipe hand_landmarker model to {_MODEL_PATH} ...")
        urllib.request.urlretrieve(_MODEL_URL, _MODEL_PATH)
        print("[OK] MediaPipe hand_landmarker model downloaded.")
    return _MODEL_PATH


# ─── Extractor ────────────────────────────────────────────────────────────────
class HandExtractor:
    def __init__(self, running_mode="IMAGE"):
        model_path = _ensure_model()
        mode = (
            mp_vision.RunningMode.IMAGE
            if running_mode == "IMAGE"
            else mp_vision.RunningMode.VIDEO
        )
        base_opts = mp_python.BaseOptions(model_asset_path=model_path)
        opts = mp_vision.HandLandmarkerOptions(
            base_options=base_opts,
            running_mode=mode,
            num_hands=1,
            min_hand_detection_confidence=0.60,
            min_hand_presence_confidence=0.60,
            min_tracking_confidence=0.50,
        )
        self._landmarker = mp_vision.HandLandmarker.create_from_options(opts)
        self._running_mode = running_mode
        self._ts = 0  # video timestamp counter (ms)

    def extract(self, image_rgb: np.ndarray) -> dict | None:
        """
        Run MediaPipe on an RGB numpy array.
        Returns dict with 21 landmarks + handedness, or None if no hand detected.
        """
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=image_rgb)

        if self._running_mode == "IMAGE":
            result = self._landmarker.detect(mp_image)
        else:
            self._ts += 33  # ~30 fps
            result = self._landmarker.detect_for_video(mp_image, self._ts)

        if not result.hand_landmarks:
            return None

        raw_lm = result.hand_landmarks[0]  # 21 NormalizedLandmarks
        h, w = image_rgb.shape[:2]

        landmarks = [
            {
                "x": lm.x,
                "y": lm.y,
                "z": lm.z,
                "px": int(lm.x * w),
                "py": int(lm.y * h),
            }
            for lm in raw_lm
        ]

        handedness = "Right"
        if result.handedness:
            handedness = result.handedness[0][0].display_name

        return {
            "landmarks": landmarks,
            "handedness": handedness,
        }

    def close(self):
        self._landmarker.close()


# ─── Module-level singletons ──────────────────────────────────────────────────
_static_extractor: HandExtractor | None = None
_live_extractor: HandExtractor | None = None


def get_static_extractor() -> HandExtractor:
    global _static_extractor
    if _static_extractor is None:
        _static_extractor = HandExtractor(running_mode="IMAGE")
    return _static_extractor


def get_live_extractor() -> HandExtractor:
    global _live_extractor
    if _live_extractor is None:
        _live_extractor = HandExtractor(running_mode="VIDEO")
    return _live_extractor
