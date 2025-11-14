from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
import os
from dotenv import load_dotenv

from .recognition import FaceRecognitionService, PetRecognitionService
from .config import settings

# Load environment variables
load_dotenv()

app = FastAPI(
    title="Vigilancia ML Service",
    description="Machine Learning service for face and pet recognition",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
face_service = FaceRecognitionService()
pet_service = PetRecognitionService()

# Response models
class DetectionResult(BaseModel):
    type: str  # 'person' or 'pet'
    confidence: float
    is_known: bool
    identity: Optional[str] = None
    bounding_box: Optional[dict] = None

class HealthResponse(BaseModel):
    status: str
    service: str
    models_loaded: bool

# Routes
@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    return {
        "status": "ok",
        "service": "ml-service",
        "models_loaded": face_service.is_ready() and pet_service.is_ready()
    }

@app.post("/api/detect/face", response_model=List[DetectionResult])
async def detect_faces(file: UploadFile = File(...)):
    """
    Detect and recognize faces in an image
    """
    try:
        # Read image file
        contents = await file.read()

        # Process image
        results = await face_service.detect_and_recognize(contents)

        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/detect/pet", response_model=List[DetectionResult])
async def detect_pets(file: UploadFile = File(...)):
    """
    Detect and recognize pets in an image
    """
    try:
        # Read image file
        contents = await file.read()

        # Process image
        results = await pet_service.detect_and_recognize(contents)

        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/detect/all", response_model=List[DetectionResult])
async def detect_all(file: UploadFile = File(...)):
    """
    Detect and recognize both faces and pets in an image
    """
    try:
        # Read image file
        contents = await file.read()

        # Process image for both faces and pets
        face_results = await face_service.detect_and_recognize(contents)
        pet_results = await pet_service.detect_and_recognize(contents)

        return face_results + pet_results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/train/face")
async def train_face_model(
    person_id: str,
    files: List[UploadFile] = File(...)
):
    """
    Train/update face recognition model with new images
    """
    try:
        images = []
        for file in files:
            contents = await file.read()
            images.append(contents)

        await face_service.train_person(person_id, images)

        return {"status": "success", "person_id": person_id, "images_count": len(images)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/train/pet")
async def train_pet_model(
    pet_id: str,
    files: List[UploadFile] = File(...)
):
    """
    Train/update pet recognition model with new images
    """
    try:
        images = []
        for file in files:
            contents = await file.read()
            images.append(contents)

        await pet_service.train_pet(pet_id, images)

        return {"status": "success", "pet_id": pet_id, "images_count": len(images)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/train/face/{person_id}")
async def remove_face_training(person_id: str):
    """
    Remove person from recognition model
    """
    try:
        await face_service.remove_person(person_id)
        return {"status": "success", "person_id": person_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/train/pet/{pet_id}")
async def remove_pet_training(pet_id: str):
    """
    Remove pet from recognition model
    """
    try:
        await pet_service.remove_pet(pet_id)
        return {"status": "success", "pet_id": pet_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=True
    )
