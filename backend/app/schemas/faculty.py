from pydantic import BaseModel
from typing import Optional


class FacultyDashboard(BaseModel):
    faculty_id: int
    name: str
    department: str
    subjects: list[dict]
    class_analytics: dict
    weak_students: list[dict]
    attendance_reports: list[dict]
    recent_assignments: list[dict]
