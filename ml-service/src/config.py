from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # Model Configuration
    FACE_RECOGNITION_MODEL: str = "hog"
    FACE_DETECTION_CONFIDENCE: float = 0.6
    PET_DETECTION_CONFIDENCE: float = 0.7

    # Backend API
    BACKEND_URL: str = "http://localhost:3000"

    # Storage
    MODEL_PATH: str = "./models"
    TEMP_PATH: str = "./temp"

    # Performance
    MAX_WORKERS: int = 4
    BATCH_SIZE: int = 8

    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
