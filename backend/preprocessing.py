
import cv2
import numpy as np


IMAGE_SIZE = 224
ROI_SCALE = 0.75


def preprocess_image(image_bytes: bytes) -> np.ndarray:
    """
    Reproduce the preprocessing used in webcam_test_full.py.

    Steps:
    1. Decode uploaded image.
    2. Mirror image horizontally.
    3. Extract central 75% square ROI.
    4. Convert BGR to RGB.
    5. Resize to 224 x 224.
    6. Convert to float32 without normalization.
    """

    if not image_bytes:
        raise ValueError("Empty image received")

    image_array = np.frombuffer(image_bytes, dtype=np.uint8)

    frame = cv2.imdecode(
        image_array,
        cv2.IMREAD_COLOR
    )

    if frame is None:
        raise ValueError("Invalid image format")

    # Match original webcam implementation
    frame = cv2.flip(frame, 1)

    height, width, _ = frame.shape

    box_size = int(min(height, width) * ROI_SCALE)

    if box_size <= 0:
        raise ValueError("Invalid image dimensions")

    x1 = (width - box_size) // 2
    y1 = (height - box_size) // 2

    x2 = x1 + box_size
    y2 = y1 + box_size

    roi = frame[y1:y2, x1:x2]

    roi_rgb = cv2.cvtColor(
        roi,
        cv2.COLOR_BGR2RGB
    )

    resized = cv2.resize(
        roi_rgb,
        (IMAGE_SIZE, IMAGE_SIZE)
    )

    image = resized.astype(np.float32)

    # Add batch dimension
    image = np.expand_dims(image, axis=0)

    return image
