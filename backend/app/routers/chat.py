from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User, UserRole
from app.models.student import Student
from app.services.chat_service import chat_service
from app.utils.auth import require_roles

router = APIRouter(prefix="/api/chat", tags=["AI Chat Assistant"])


class ChatRequest(BaseModel):
    query: str


@router.post("/ask")
def ask_assistant(
    request: ChatRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(UserRole.STUDENT)),
):
    student = db.query(Student).filter(Student.user_id == user.id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return chat_service.process_query(db, student, request.query)
