from pydantic import BaseModel
from typing import Optional


class AssignmentCreate(BaseModel):
    subject_id: int
    title: str
    description: Optional[str] = ""
    due_date: str
    priority: str = "medium"
    max_marks: float = 100


class AssignmentResponse(BaseModel):
    id: int
    subject_id: int
    subject_name: str
    title: str
    description: Optional[str]
    due_date: str
    priority: str
    max_marks: float
    status: Optional[str] = "pending"
    grade: Optional[float] = None
    faculty_remarks: Optional[str] = None
    submission_date: Optional[str] = None
    is_overdue: bool = False
