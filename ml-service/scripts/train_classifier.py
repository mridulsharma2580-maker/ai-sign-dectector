import os
import sys
import glob
import json
import numpy as np
from PIL import Image
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import classification_report, accuracy_score

# Ensure src/ is importable
app_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, app_root)

from src.extractors.hand_extractor import HandExtractor
from src.features.geometry import compute_features, feature_vector

DATASET_DIR = os.path.join(app_root, "dataset", "asl_dataset")
WEIGHTS_DIR = os.path.join(app_root, "weights")

def load_data():
    extractor = HandExtractor(running_mode="IMAGE")
    X, y = [], []
    
    classes = [d for d in os.listdir(DATASET_DIR) if os.path.isdir(os.path.join(DATASET_DIR, d)) and d.isalpha() and len(d) == 1]
    classes.sort()

    total_skipped = 0
    total_processed = 0

    print(f"Found {len(classes)} classes to process: {classes}")

    for cls in classes:
        print(f"Processing class '{cls}'...")
        folder_path = os.path.join(DATASET_DIR, cls)
        # Handle jpg, jpeg, png
        image_files = glob.glob(os.path.join(folder_path, "*.[jp][pn]*"))
        # Limit to 300 images per class for balanced and fast training
        image_files = image_files[:300]
        
        for img_path in image_files:
            try:
                img = Image.open(img_path).convert("RGB")
                img_array = np.array(img)
                
                result = extractor.extract(img_array)
                if result is None:
                    total_skipped += 1
                    continue
                
                features = compute_features(result["landmarks"])
                f_vec = feature_vector(features)
                
                X.append(f_vec)
                y.append(cls.upper())
                total_processed += 1
                
            except Exception as e:
                print(f"Error processing {img_path}: {e}")
                total_skipped += 1
        
    extractor.close()
    print(f"Extracted features for {total_processed} images. Skipped {total_skipped} (no hand detected or read error).")
    return np.array(X), np.array(y)

def train():
    os.makedirs(WEIGHTS_DIR, exist_ok=True)
    
    print("Loading data and computing MediaPipe features...")
    X, y = load_data()
    
    if len(X) == 0:
        print("No data extracted. Aborting.")
        return

    # Filter out classes with too few samples
    y_counts = {c: list(y).count(c) for c in set(y)}
    print(f"Sample counts per class: {y_counts}")
    valid_indices = [i for i, label in enumerate(y) if y_counts[label] >= 5]
    
    if len(valid_indices) < len(y):
        print(f"Dropped {len(y) - len(valid_indices)} samples from underrepresented classes.")
        X = np.array([X[i] for i in valid_indices])
        y = np.array([y[i] for i in valid_indices])

    # Encode labels
    le = LabelEncoder()
    y_encoded = le.fit_transform(y)
    
    # Save the label encoder mapping
    classes_mapping = {int(i): str(cls) for i, cls in enumerate(le.classes_)}
    with open(os.path.join(WEIGHTS_DIR, "xgb_classes.json"), "w") as f:
        json.dump(classes_mapping, f)

    # Train/test split (no stratify to prevent crashes on very small classes)
    X_train, X_test, y_train, y_test = train_test_split(X, y_encoded, test_size=0.15, random_state=42)
    
    print(f"Training XGBoost on {len(X_train)} samples...")
    # XGBoost configuration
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
    
    unique_labels = np.unique(y_test)
    target_names = le.inverse_transform(unique_labels)
    print(classification_report(y_test, y_pred, labels=unique_labels, target_names=target_names))

if __name__ == "__main__":
    train()
