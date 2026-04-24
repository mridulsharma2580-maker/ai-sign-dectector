import os
import sys
import json
import cv2
import numpy as np
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import classification_report, accuracy_score

# Ensure src/ is importable
app_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, app_root)

from src.extractors.hand_extractor import HandExtractor
from src.features.geometry import compute_features, feature_vector

ARCHIVE_DIR = "D:/archive"
VIDEOS_DIR = os.path.join(ARCHIVE_DIR, "videos")
WLASL_JSON_PATH = os.path.join(ARCHIVE_DIR, "WLASL_v0.3.json")
NSLT_100_PATH = os.path.join(ARCHIVE_DIR, "nslt_100.json")

WEIGHTS_DIR = os.path.join(app_root, "weights")

def load_data():
    extractor = HandExtractor(running_mode="IMAGE")
    X, y = [], []
    
    print("Loading NSLT 100 subset valid video IDs...")
    with open(NSLT_100_PATH, "r") as f:
        valid_vids = set(json.load(f).keys())
    
    print("Loading WLASL JSON...")
    with open(WLASL_JSON_PATH, "r", encoding="utf-8") as f:
        wlasl_data = json.load(f)
        
    total_processed = 0
    total_skipped = 0
    total_videos = len(valid_vids)
    
    for entry in wlasl_data:
        gloss = entry["gloss"]
        for instance in entry["instances"]:
            vid_id = instance["video_id"]
            if vid_id not in valid_vids:
                continue
                
            video_path = os.path.join(VIDEOS_DIR, f"{vid_id}.mp4")
            if not os.path.exists(video_path):
                total_skipped += 1
                continue
                
            try:
                cap = cv2.VideoCapture(video_path)
                frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
                if frame_count <= 0:
                    total_skipped += 1
                    continue
                    
                # Extract middle frame
                cap.set(cv2.CAP_PROP_POS_FRAMES, frame_count // 2)
                ret, frame = cap.read()
                cap.release()
                
                if not ret:
                    total_skipped += 1
                    continue
                    
                # Convert BGR to RGB for MediaPipe
                img_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                
                result = extractor.extract(img_rgb)
                if result is None:
                    total_skipped += 1
                    continue
                    
                features = compute_features(result["landmarks"])
                f_vec = feature_vector(features)
                
                X.append(f_vec)
                y.append(gloss.upper())
                total_processed += 1
                
                if total_processed % 50 == 0:
                    print(f"Processed {total_processed} videos... (Skipped {total_skipped})")
                    
            except Exception as e:
                print(f"Error processing video {vid_id}: {e}")
                total_skipped += 1
                
    extractor.close()
    print(f"Done! Extracted features for {total_processed} videos. Skipped {total_skipped}.")
    return np.array(X), np.array(y)

def train():
    os.makedirs(WEIGHTS_DIR, exist_ok=True)
    
    X, y = load_data()
    
    if len(X) == 0:
        print("No data extracted. Aborting.")
        return

    y_counts = {c: list(y).count(c) for c in set(y)}
    print(f"Total unique classes extracted: {len(y_counts)}")
    
    valid_indices = [i for i, label in enumerate(y) if y_counts[label] >= 3]
    
    if len(valid_indices) < len(y):
        print(f"Dropped {len(y) - len(valid_indices)} samples from underrepresented classes (<3 samples).")
        X = np.array([X[i] for i in valid_indices])
        y = np.array([y[i] for i in valid_indices])

    le = LabelEncoder()
    y_encoded = le.fit_transform(y)
    
    classes_mapping = {int(i): str(cls) for i, cls in enumerate(le.classes_)}
    with open(os.path.join(WEIGHTS_DIR, "xgb_classes.json"), "w") as f:
        json.dump(classes_mapping, f)

    try:
        X_train, X_test, y_train, y_test = train_test_split(X, y_encoded, test_size=0.15, stratify=y_encoded, random_state=42)
    except Exception as e:
        print("Could not stratify, falling back to random split...")
        X_train, X_test, y_train, y_test = train_test_split(X, y_encoded, test_size=0.15, random_state=42)
    
    print(f"Training XGBoost on {len(X_train)} samples...")
    model = xgb.XGBClassifier(
        n_estimators=150,
        max_depth=6,
        learning_rate=0.1,
        objective="multi:softprob",
        eval_metric="mlogloss",
        n_jobs=-1,
        tree_method="hist"
    )
    
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=10)
    
    model_path = os.path.join(WEIGHTS_DIR, "xgb_geometry_model.json")
    model.save_model(model_path)
    print(f"Model saved to {model_path}")
    
    print("\n--- Evaluation on Test Set ---")
    y_pred = model.predict(X_test)
    print(f"Accuracy: {accuracy_score(y_test, y_pred) * 100:.2f}%")
    
if __name__ == "__main__":
    train()
