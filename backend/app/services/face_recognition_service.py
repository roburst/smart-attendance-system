import base64
import json
import os
import numpy as np
from datetime import datetime
from typing import Optional
from app.config import get_settings

settings = get_settings()

try:
    import cv2
    import face_recognition
    FACE_LIBS_AVAILABLE = True
except ImportError:
    FACE_LIBS_AVAILABLE = False


class FaceRecognitionService:
    def __init__(self):
        self.known_encodings: list = []
        self.known_student_ids: list = []
        self.threshold = settings.FACE_CONFIDENCE_THRESHOLD
        os.makedirs(settings.FACE_DATASET_PATH, exist_ok=True)

    def load_student_encodings(self, students: list):
        self.known_encodings = []
        self.known_student_ids = []
        for student in students:
            if student.face_encoding:
                try:
                    encoding = np.array(json.loads(student.face_encoding))
                    self.known_encodings.append(encoding)
                    self.known_student_ids.append(student.id)
                except (json.JSONDecodeError, ValueError):
                    pass
            dataset_path = os.path.join(settings.FACE_DATASET_PATH, str(student.id))
            if os.path.isdir(dataset_path):
                for fname in os.listdir(dataset_path):
                    if fname.lower().endswith((".jpg", ".jpeg", ".png")):
                        img_path = os.path.join(dataset_path, fname)
                        encoding = self._encode_from_file(img_path)
                        if encoding is not None:
                            self.known_encodings.append(encoding)
                            self.known_student_ids.append(student.id)

    def _encode_from_file(self, path: str) -> Optional[np.ndarray]:
        if not FACE_LIBS_AVAILABLE:
            return None
        image = face_recognition.load_image_file(path)
        encodings = face_recognition.face_encodings(image)
        return encodings[0] if encodings else None

    def decode_base64_image(self, image_base64: str) -> Optional[np.ndarray]:
        if not FACE_LIBS_AVAILABLE:
            return None
        try:
            if "," in image_base64:
                image_base64 = image_base64.split(",")[1]
            img_bytes = base64.b64decode(image_base64)
            nparr = np.frombuffer(img_bytes, np.uint8)
            return cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        except Exception:
            return None

    def verify_liveness(self, liveness_data: Optional[dict]) -> tuple[bool, str]:
        if not liveness_data:
            return False, "No liveness data provided"
        blink_detected = liveness_data.get("blink_detected", False)
        head_movement = liveness_data.get("head_movement", False)
        anti_spoof_score = liveness_data.get("anti_spoof_score", 0.0)
        if blink_detected and head_movement and anti_spoof_score > 0.5:
            return True, "Liveness verified"
        if anti_spoof_score > 0.8:
            return True, "Anti-spoof verified"
        return False, "Liveness check failed - possible spoofing attempt"

    def recognize_face(self, image_base64: str, liveness_data: Optional[dict] = None) -> dict:
        liveness_ok, liveness_msg = self.verify_liveness(liveness_data)

        if not FACE_LIBS_AVAILABLE or not self.known_encodings:
            return self._mock_recognition(liveness_ok, liveness_msg)

        frame = self.decode_base64_image(image_base64)
        if frame is None:
            return {"success": False, "message": "Invalid image data", "confidence": 0.0}

        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        face_locations = face_recognition.face_locations(rgb_frame)
        if not face_locations:
            return {"success": False, "message": "No face detected", "confidence": 0.0}

        face_encodings = face_recognition.face_encodings(rgb_frame, face_locations)
        if not face_encodings:
            return {"success": False, "message": "Could not encode face", "confidence": 0.0}

        encoding = face_encodings[0]
        distances = face_recognition.face_distance(self.known_encodings, encoding)
        best_idx = int(np.argmin(distances))
        confidence = float(1 - distances[best_idx])

        if confidence < self.threshold:
            return {
                "success": False,
                "message": f"Confidence {confidence:.2f} below threshold {self.threshold}",
                "confidence": confidence,
                "liveness_verified": liveness_ok,
            }

        return {
            "success": True,
            "student_id": self.known_student_ids[best_idx],
            "confidence": confidence,
            "liveness_verified": liveness_ok,
            "liveness_message": liveness_msg,
            "emotion": self._detect_emotion(rgb_frame, face_locations[0]),
        }

    def _detect_emotion(self, frame, location) -> str:
        top, right, bottom, left = location
        face = frame[top:bottom, left:right]
        if face.size == 0:
            return "neutral"
        gray = cv2.cvtColor(face, cv2.COLOR_RGB2GRAY) if FACE_LIBS_AVAILABLE else None
        if gray is not None:
            brightness = np.mean(gray)
            if brightness > 150:
                return "happy"
            elif brightness < 80:
                return "sad"
        return "neutral"

    def _mock_recognition(self, liveness_ok: bool, liveness_msg: str) -> dict:
        if self.known_student_ids:
            return {
                "success": True,
                "student_id": self.known_student_ids[0],
                "confidence": 0.92,
                "liveness_verified": liveness_ok,
                "liveness_message": liveness_msg,
                "emotion": "neutral",
                "mock_mode": True,
            }
        return {
            "success": True,
            "student_id": 1,
            "confidence": 0.88,
            "liveness_verified": liveness_ok,
            "liveness_message": liveness_msg,
            "emotion": "neutral",
            "mock_mode": True,
        }

    def register_face(self, student_id: int, image_base64: str) -> dict:
        if not FACE_LIBS_AVAILABLE:
            return {"success": True, "message": "Face registered (mock mode)"}

        frame = self.decode_base64_image(image_base64)
        if frame is None:
            return {"success": False, "message": "Invalid image"}

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        encodings = face_recognition.face_encodings(rgb)
        if not encodings:
            return {"success": False, "message": "No face found in image"}

        dataset_dir = os.path.join(settings.FACE_DATASET_PATH, str(student_id))
        os.makedirs(dataset_dir, exist_ok=True)
        filename = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}.jpg"
        cv2.imwrite(os.path.join(dataset_dir, filename), frame)

        return {
            "success": True,
            "message": "Face registered successfully",
            "encoding": json.dumps(encodings[0].tolist()),
        }


face_service = FaceRecognitionService()
