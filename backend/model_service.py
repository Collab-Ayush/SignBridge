
import json
from pathlib import Path

import numpy as np
import tensorflow as tf

from preprocessing import preprocess_image


BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "models"

MODEL_PATH = MODEL_DIR / "ASL_MobileNet_Full.keras"
CLASS_PATH = MODEL_DIR / "class_names.json"
METADATA_PATH = MODEL_DIR / "model_metadata.json"

CONFIDENCE_THRESHOLD = 0.60


class SignLanguageModel:

    def __init__(self):
        self.model = None
        self.class_names = []
        self.metadata = {}

    def load(self):

        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                f"Model not found: {MODEL_PATH}"
            )

        if not CLASS_PATH.exists():
            raise FileNotFoundError(
                f"Class file not found: {CLASS_PATH}"
            )

        print("Loading SignBridge AI model...")

        self.model = tf.keras.models.load_model(
            MODEL_PATH,
            compile=False
        )

        with open(CLASS_PATH, "r", encoding="utf-8") as file:
            class_data = json.load(file)

        if isinstance(class_data, list):
            self.class_names = class_data

        elif isinstance(class_data, dict):
            self.class_names = (
                class_data.get("class_names")
                or class_data.get("classes")
                or list(class_data.keys())
            )

        else:
            raise ValueError("Invalid class_names.json")

        output_classes = int(self.model.output_shape[-1])

        if len(self.class_names) != output_classes:
            raise ValueError(
                "Model output count does not match class names"
            )

        if METADATA_PATH.exists():
            with open(
                METADATA_PATH,
                "r",
                encoding="utf-8"
            ) as file:
                self.metadata = json.load(file)

        print("Model loaded successfully!")
        print("Input shape:", self.model.input_shape)
        print("Output shape:", self.model.output_shape)
        print("Classes:", self.class_names)

    def predict(self, image_bytes: bytes):

        if self.model is None:
            raise RuntimeError("Model is not loaded")

        image = preprocess_image(image_bytes)

        predictions = self.model.predict(
            image,
            verbose=0
        )[0]

        predictions = np.asarray(
            predictions,
            dtype=np.float32
        )

        if not np.all(np.isfinite(predictions)):
            raise ValueError("Model returned invalid predictions")

        predicted_index = int(np.argmax(predictions))

        confidence = float(predictions[predicted_index])

        predicted_class = self.class_names[predicted_index]

        # Return the top three model outputs
        top_indices = np.argsort(predictions)[::-1][:3]

        top_predictions = [
            {
                "label": self.class_names[int(index)],
                "confidence": float(predictions[index])
            }
            for index in top_indices
        ]

        return {
            "prediction": predicted_class,
            "confidence": confidence,
            "accepted": confidence >= CONFIDENCE_THRESHOLD,
            "display_prediction": (
                predicted_class
                if confidence >= CONFIDENCE_THRESHOLD
                else "Uncertain"
            ),
            "top_predictions": top_predictions
        }


sign_model = SignLanguageModel()
