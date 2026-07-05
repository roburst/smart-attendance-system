from pydantic import BaseModel


class AdminStats(BaseModel):
    total_students: int
    total_faculty: int
    total_subjects: int
    total_attendance_today: int
    active_sessions: int
    face_datasets_count: int
    audit_logs: list[dict]
    recent_notifications: list[dict]
