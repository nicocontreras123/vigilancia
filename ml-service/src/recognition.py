import cv2
import numpy as np
from typing import List, Optional
import pickle
import os
from pathlib import Path
try:
    import face_recognition
    FACE_RECOGNITION_AVAILABLE = True
except ImportError:
    FACE_RECOGNITION_AVAILABLE = False
    print("⚠️  face_recognition not available. Face detection will be limited.")

from .config import settings

class FaceRecognitionService:
    """Service for face detection and recognition"""

    def __init__(self):
        self.model_path = Path(settings.MODEL_PATH) / "faces"
        self.model_path.mkdir(parents=True, exist_ok=True)
        self.encodings_file = self.model_path / "encodings.pkl"
        self.known_encodings = []
        self.known_ids = []
        if FACE_RECOGNITION_AVAILABLE:
            self._load_encodings()

    def _load_encodings(self):
        """Load saved face encodings"""
        if self.encodings_file.exists():
            try:
                with open(self.encodings_file, 'rb') as f:
                    data = pickle.load(f)
                    self.known_encodings = data.get('encodings', [])
                    self.known_ids = data.get('ids', [])
            except Exception as e:
                print(f"Error loading encodings: {e}")

    def _save_encodings(self):
        """Save face encodings to disk"""
        try:
            with open(self.encodings_file, 'wb') as f:
                pickle.dump({
                    'encodings': self.known_encodings,
                    'ids': self.known_ids
                }, f)
        except Exception as e:
            print(f"Error saving encodings: {e}")

    def is_ready(self) -> bool:
        """Check if service is ready"""
        return FACE_RECOGNITION_AVAILABLE

    async def detect_and_recognize(self, image_bytes: bytes) -> List[dict]:
        """
        Detect and recognize faces in an image

        Args:
            image_bytes: Image data as bytes

        Returns:
            List of detection results
        """
        if not FACE_RECOGNITION_AVAILABLE:
            return []

        # Convert bytes to numpy array
        nparr = np.frombuffer(image_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

        # Detect faces
        face_locations = face_recognition.face_locations(
            rgb_image,
            model=settings.FACE_RECOGNITION_MODEL
        )
        face_encodings = face_recognition.face_encodings(rgb_image, face_locations)

        results = []
        for (top, right, bottom, left), encoding in zip(face_locations, face_encodings):
            # Try to match with known faces
            is_known = False
            identity = None
            confidence = 0.95  # High confidence for face detection itself

            if len(self.known_encodings) > 0:
                # Compare with known faces
                matches = face_recognition.compare_faces(
                    self.known_encodings,
                    encoding,
                    tolerance=0.4  # Lower tolerance = stricter matching (0.6 is default, 0.4 is stricter)
                )
                face_distances = face_recognition.face_distance(
                    self.known_encodings,
                    encoding
                )

                if len(face_distances) > 0:
                    best_match_index = np.argmin(face_distances)
                    if matches[best_match_index]:
                        is_known = True
                        identity = self.known_ids[best_match_index]
                        # Confidence based on face distance (0.0 = perfect match, 1.0 = no match)
                        confidence = max(0.0, min(1.0, 1 - face_distances[best_match_index]))

            # For unknown persons, confidence represents detection certainty (not recognition)
            # face_recognition library detects faces with high accuracy, so we use 0.95
            # You could also implement a quality score based on face size, clarity, etc.

            results.append({
                'type': 'person',
                'confidence': float(confidence),
                'is_known': is_known,
                'identity': identity,
                'bounding_box': {
                    'top': int(top),
                    'right': int(right),
                    'bottom': int(bottom),
                    'left': int(left)
                }
            })

        return results

    async def train_person(self, person_id: str, images: List[bytes]):
        """
        Train the model with new face images

        Args:
            person_id: ID of the person
            images: List of image bytes
        """
        new_encodings = []

        for image_bytes in images:
            # Convert bytes to numpy array
            nparr = np.frombuffer(image_bytes, np.uint8)
            image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

            # Get face encodings
            encodings = face_recognition.face_encodings(rgb_image)
            if encodings:
                new_encodings.append(encodings[0])

        # Remove old encodings for this person
        indices_to_remove = [i for i, id in enumerate(self.known_ids) if id == person_id]
        for index in sorted(indices_to_remove, reverse=True):
            del self.known_encodings[index]
            del self.known_ids[index]

        # Add new encodings
        self.known_encodings.extend(new_encodings)
        self.known_ids.extend([person_id] * len(new_encodings))

        # Save to disk
        self._save_encodings()

    async def remove_person(self, person_id: str):
        """Remove a person from the recognition model"""
        indices_to_remove = [i for i, id in enumerate(self.known_ids) if id == person_id]
        for index in sorted(indices_to_remove, reverse=True):
            del self.known_encodings[index]
            del self.known_ids[index]

        self._save_encodings()


class PetRecognitionService:
    """Service for pet detection and recognition"""

    def __init__(self):
        self.model_path = Path(settings.MODEL_PATH) / "pets"
        self.model_path.mkdir(parents=True, exist_ok=True)
        # TODO: Load pet detection model (YOLO, etc.)

    def is_ready(self) -> bool:
        """Check if service is ready"""
        return True

    async def detect_and_recognize(self, image_bytes: bytes) -> List[dict]:
        """
        Detect and recognize pets in an image

        Args:
            image_bytes: Image data as bytes

        Returns:
            List of detection results
        """
        # TODO: Implement pet detection and recognition
        # This is a placeholder implementation
        return []

    async def train_pet(self, pet_id: str, images: List[bytes]):
        """
        Train the model with new pet images

        Args:
            pet_id: ID of the pet
            images: List of image bytes
        """
        # TODO: Implement pet training
        pass

    async def remove_pet(self, pet_id: str):
        """Remove a pet from the recognition model"""
        # TODO: Implement pet removal
        pass
