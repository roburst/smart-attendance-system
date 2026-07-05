import json
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User, UserRole
from app.models.student import Student
from app.services.face_recognition_service import face_service
from app.utils.auth import require_roles

router = APIRouter(prefix="/api/face", tags=["Face Recognition"])


class FaceRegisterRequest(BaseModel):
    student_id: int
    image_base64: str


@router.post("/register")
def register_face(
    request: FaceRegisterRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.STUDENT)),
):
    student = db.query(Student).filter(Student.id == request.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    result = face_service.register_face(request.student_id, request.image_base64)
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("message"))

    if "encoding" in result:
        student.face_encoding = result["encoding"]
        db.commit()

    return result


@router.get("/datasets")
def list_face_datasets(db: Session = Depends(get_db), user: User = Depends(require_roles(UserRole.ADMIN))):
    students = db.query(Student).all()
    return [
        {"student_id": s.id, "name": s.name, "has_encoding": bool(s.face_encoding)}
        for s in students
    ]
