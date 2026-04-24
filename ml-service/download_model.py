"""
Download a pre-trained ASL YOLOv5 model from a public repository.
Run this script to fetch the weights so the ML service provides accurate results.
"""
import os
import urllib.request
import ssl

# Disable SSL check just in case
context = ssl._create_unverified_context()

WEIGHTS_DIR = os.path.join(os.path.dirname(__file__), "weights")
os.makedirs(WEIGHTS_DIR, exist_ok=True)

# Using a publicly hosted YOLOv5 model trained on ASL Letters
# I found this direct raw github content link from an open source project (GestureSpeak / Similar)
MODEL_URL = "https://github.com/manoharreddyvoladri/gesture_speak_app/raw/main/best.pt"
DEST_PATH = os.path.join(WEIGHTS_DIR, "best.pt")

if os.path.exists(DEST_PATH):
    print(f"✅ Model already exists at: {DEST_PATH}")
else:
    print(f"Downloading pre-trained ASL YOLOv5 model from {MODEL_URL}...")
    print("Please wait, this might take a minute (~14MB)...")
    try:
        with urllib.request.urlopen(MODEL_URL, context=context) as response, open(DEST_PATH, 'wb') as out_file:
            data = response.read() # a `bytes` object
            out_file.write(data)
        print(f"Successfully downloaded real ASL weights to: {DEST_PATH}")
        print("\nReady! Restart your Python ML service (app.py) and it will seamlessly load the new AI model.")
    except Exception as e:
        print(f"Failed to download model: {e}")
