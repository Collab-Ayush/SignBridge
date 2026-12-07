
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from model_service import sign_model


MAX_IMAGE_SIZE = 5 * 1024 * 1024

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp"
}


@asynccontextmanager
async def lifespan(app: FastAPI):

    # Load the model once during application startup
    sign_model.load()

    yield

    print("SignBridge backend shutting down")


app = FastAPI(
    title="SignBridge API",
    description="AI-powered American Sign Language alphabet recognition",
    version="1.0.0",
    lifespan=lifespan
)


# Frontend development server permission
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://192.168.56.1:3000",
        "http://172.20.10.2:3000"
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/")
def home():

    return {
        "application": "SignBridge",
        "message": "SignBridge AI backend is running",
        "version": "1.0.0",
        "documentation": "/docs"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "model_loaded": sign_model.model is not None
    }


@app.get("/model-info")
def model_info():

    if sign_model.model is None:
        raise HTTPException(
            status_code=503,
            detail="AI model is not loaded"
        )

    return {
        "model_name": sign_model.metadata.get(
            "model_name",
            "ASL_MobileNet_Full"
        ),
        "architecture": sign_model.metadata.get(
            "architecture",
            "MobileNetV2"
        ),
        "number_of_classes": len(sign_model.class_names),
        "classes": sign_model.class_names,
        "input_shape": [224, 224, 3],
        "test_accuracy": sign_model.metadata.get(
            "test_accuracy"
        ),
        "model_size_mb": sign_model.metadata.get(
            "model_size_mb"
        )
    }


@app.post("/predict")
async def predict_sign(
    file: UploadFile = File(...)
):

    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Please upload a JPG, PNG or WEBP image"
        )

    image_bytes = await file.read()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty"
        )

    if len(image_bytes) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image size must be less than 5 MB"
        )

    try:

        result = sign_model.predict(image_bytes)

        return {
            "status": "success",
            **result
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:

        print("Prediction error:", error)

        raise HTTPException(
            status_code=500,
            detail="Unable to process the image"
        )
