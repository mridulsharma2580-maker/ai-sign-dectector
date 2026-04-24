"""
Module — XGBoost Inference
Loads the trained XGBoost model and provides an evaluate() method.
"""
import os
import json
import xgboost as xgb
import numpy as np

WEIGHTS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "weights"))
MODEL_PATH = os.path.join(WEIGHTS_DIR, "xgb_geometry_model.json")
CLASSES_PATH = os.path.join(WEIGHTS_DIR, "xgb_classes.json")

class XGBClassifierFallback:
    def __init__(self):
        self.model = None
        self.classes = {}
        self.is_ready = False
        
        self.load_model()
        
    def load_model(self):
        if os.path.exists(MODEL_PATH) and os.path.exists(CLASSES_PATH):
            try:
                self.model = xgb.XGBClassifier()
                self.model.load_model(MODEL_PATH)
                
                with open(CLASSES_PATH, "r") as f:
                    # JSON keys are always strings, map them back to int if needed or just use index
                    raw_classes = json.load(f)
                    self.classes = {int(k): v for k, v in raw_classes.items()}
                
                self.is_ready = True
                print("XGBoost Classifier successfully loaded as fallback.")
            except Exception as e:
                print(f"Failed to load XGBoost model: {e}")
        else:
            print("XGBoost model/classes not found. Run train_classifier.py to enable ML fallback.")

    def classify(self, feature_vector: list) -> dict:
        """
        Takes the flat 1D feature_vector.
        Returns:
          label       : str | None
          confidence  : float
          evidence    : dict
        """
        if not self.is_ready:
            return {"label": None, "confidence": 0.0, "evidence": {}, "branch": "xgboost"}
            
        try:
            # XGBoost expects 2D array: shape (1, num_features)
            X = np.array([feature_vector])
            
            # predict_proba returns probabilities for all classes
            probs = self.model.predict_proba(X)[0]
            
            best_idx = int(np.argmax(probs))
            best_conf = float(probs[best_idx])
            best_label = self.classes.get(best_idx, "Unknown")
            
            return {
                "label": best_label,
                "confidence": best_conf,
                "evidence": {"method": "xgb_predict_proba"},
                "branch": "xgboost"
            }
        except Exception as e:
            return {"label": None, "confidence": 0.0, "evidence": {"error": str(e)}, "branch": "xgboost"}
