"""
ML Service — Flask App
Hybrid Sign Detection: MediaPipe Hand Landmarks + Rule Engine + Stabiliser
"""
import os
import sys
import io
import base64
from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image

# Ensure src/ is importable
sys.path.insert(0, os.path.dirname(__file__))

from src.inference.pipeline import predict_image, predict_live_frame, update_thresholds

# ─── App Setup ───────────────────────────────────────────────────────────────
app = Flask(__name__)
CORS(app)

print("[OK] MediaPipe Hybrid Sign Detection System is ready.")
print("   Pipeline: Hand Landmarks -> Geometry Features -> Rule Engine -> Stabiliser")


# ─── Health check ─────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return jsonify({
        "status": "ok",
        "service": "sign-detector-ml",
        "mode": "mediapipe-hybrid",
        "pipeline": ["mediapipe-hand", "geometry-features", "rule-engine", "stabiliser"],
    })


# ─── Static image prediction (file upload) ───────────────────────────────────
@app.post("/predict")
def predict():
    """Accepts a multipart image file, returns detected sign."""
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    try:
        image = Image.open(file.stream).convert("RGB")
    except Exception:
        return jsonify({"error": "Invalid image file"}), 400

    result = predict_image(image, getattr(file, "filename", ""))
    return jsonify(result)


# ─── Live camera prediction (base64 frame) ───────────────────────────────────
@app.post("/predict-live")
def predict_live():
    """Accepts a base64-encoded webcam frame, returns detected sign + stable word state."""
    data = request.get_json()
    if not data or "frame" not in data:
        return jsonify({"error": "No frame provided"}), 400

    try:
        result = predict_live_frame(data["frame"])
    except Exception as e:
        return jsonify({"error": str(e), "label": None, "confidence": 0.0}), 500

    return jsonify(result)


# ─── Threshold configuration update ─────────────────────────────────────────
@app.post("/config/thresholds")
def set_thresholds():
    """Allow Node backend to push updated threshold config at runtime."""
    cfg = request.get_json()
    if not cfg:
        return jsonify({"error": "No config provided"}), 400
    update_thresholds(cfg)
    return jsonify({"status": "thresholds updated", "applied": cfg})


# ─── Entry Point ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    from dotenv import load_dotenv
    load_dotenv()
    port = int(os.environ.get("PORT", 8000))
    print(f"ML Service running on port {port}")
    app.run(host="0.0.0.0", port=port, debug=False)
