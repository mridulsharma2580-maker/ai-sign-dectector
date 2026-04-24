"""
Module — Inference Pipeline
Orchestrates: Extractor → Feature Calc → Quality Gate → Motion Gate → Rule Engine → Stabiliser
Returns a unified result dict compatible with the existing Flask API.
"""
import cv2
import numpy as np
import io
import base64
from PIL import Image, ImageDraw

from src.extractors.hand_extractor import get_static_extractor, get_live_extractor
from src.features.geometry import compute_features, feature_vector
from src.features.motion import MotionAnalyser
from src.rules.rule_engine import RuleEngine
from src.inference.stabiliser import Stabiliser
from src.inference.xgb_classifier import XGBClassifierFallback

# ─── Shared singletons ───────────────────────────────────────────────────────
_rule_engine = RuleEngine()
_xgb_fallback = XGBClassifierFallback()
_motion_analyser = MotionAnalyser(window_size=15)
_stabiliser = Stabiliser(window=10, required_votes=7, min_confidence=0.55)

# Thresholds that can be updated from DB at boot
MOTION_STATIC_MAX = 0.02
MOTION_DYNAMIC_MIN = 0.07


def update_thresholds(cfg: dict):
    global MOTION_STATIC_MAX, MOTION_DYNAMIC_MIN
    _rule_engine.update_thresholds(cfg)
    MOTION_STATIC_MAX = cfg.get("motion_static_max", MOTION_STATIC_MAX)
    MOTION_DYNAMIC_MIN = cfg.get("motion_dynamic_min", MOTION_DYNAMIC_MIN)


# ─── Annotation helper ───────────────────────────────────────────────────────
def _annotate(pil_image: Image.Image, label: str, confidence: float, landmarks=None) -> str:
    """Draw landmark dots + label banner and return base64 string."""
    draw = ImageDraw.Draw(pil_image)
    w, h = pil_image.size

    # Draw landmark dots
    if landmarks:
        for lm in landmarks:
            cx, cy = int(lm["x"] * w), int(lm["y"] * h)
            r = 4
            draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill="#00FF88", outline="#00FF88")

    # Banner
    if label:
        text = f"{label}  {confidence:.0%}"
        bw = len(text) * 11
        bh = 30
        draw.rectangle([0, 0, bw, bh], fill="#00FF88")
        draw.text((6, 6), text, fill="#000000")

    buf = io.BytesIO()
    pil_image.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("utf-8")


# ─── Static image prediction (file upload) ───────────────────────────────────
def predict_image(pil_image: Image.Image, filename: str = "") -> dict:
    img_rgb = np.array(pil_image)
    extractor = get_static_extractor()
    result = extractor.extract(img_rgb)

    if result is None:
        annotated = _annotate(pil_image.copy(), None, 0.0)
        return {
            "label": "No Hand Detected",
            "confidence": 0.0,
            "annotatedImage": f"data:image/png;base64,{annotated}",
            "features": {},
            "branch": "none",
            "mode": "static",
        }

    landmarks = result["landmarks"]
    features = compute_features(landmarks)
    rule_result = _rule_engine.classify(features)

    label = rule_result["label"]
    confidence = rule_result["confidence"]
    branch = rule_result["branch"]

    # --- ML Fallback ---
    if label is None and _xgb_fallback.is_ready:
        xgb_res = _xgb_fallback.classify(feature_vector(features))
        if xgb_res["label"] is not None:
            label = xgb_res["label"]
            confidence = xgb_res["confidence"]
            branch = xgb_res["branch"]
            
    label = label or "Unknown"

    annotated = _annotate(pil_image.copy(), label, confidence, landmarks)
    return {
        "label": label,
        "confidence": round(confidence, 4),
        "annotatedImage": f"data:image/png;base64,{annotated}",
        "features": features,
        "branch": rule_result["branch"],
        "mode": "static",
        "handedness": result["handedness"],
    }


# ─── Live frame prediction (websocket / HTTP stream) ─────────────────────────
def predict_live_frame(frame_b64: str) -> dict:
    # Decode base64 → PIL Image
    if "," in frame_b64:
        frame_b64 = frame_b64.split(",")[1]
    image_bytes = base64.b64decode(frame_b64)
    pil_image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img_rgb = np.array(pil_image)

    extractor = get_live_extractor()
    result = extractor.extract(img_rgb)

    if result is None:
        _stabiliser.push(None, 0.0)
        return {
            "label": "No Hand Detected",
            "confidence": 0.0,
            "annotatedImage": None,
            "branch": "none",
            "mode": "live",
            "stableLabel": None,
        }

    landmarks = result["landmarks"]
    
    # Motion gate
    _motion_analyser.push(landmarks)
    motion = _motion_analyser.motion_score()

    features = compute_features(landmarks)
    rule_result = _rule_engine.classify(features)

    label = rule_result["label"]
    confidence = rule_result["confidence"]
    branch = rule_result["branch"]

    # --- ML Fallback ---
    if label is None and _xgb_fallback.is_ready:
        xgb_res = _xgb_fallback.classify(feature_vector(features))
        if xgb_res["label"] is not None:
            label = xgb_res["label"]
            confidence = xgb_res["confidence"]
            branch = xgb_res["branch"]

    # Stabilisation
    _stabiliser.push(label, confidence)
    stable = _stabiliser.stable_label()

    annotated = _annotate(pil_image.copy(), label or "?", confidence, landmarks)
    return {
        "label": label or "No Sign",
        "confidence": round(confidence, 4),
        "annotatedImage": f"data:image/png;base64,{annotated}",
        "features": features,
        "branch": branch,
        "mode": "live",
        "motionScore": motion,
        "stableLabel": stable,
        "handedness": result["handedness"],
    }
