from pydantic import BaseModel
from typing import Optional


class AttendanceMarkRequest(BaseModel):
    image_base64: str
    subject_id: int
    classroom_id: int
    session_id: Optional[int] = None
    device_info: Optional[str] = "webcam"
    liveness_data: Optional[dict] = None


class AttendanceRecordResponse(BaseModel):
    id: int
    student_id: int
    student_name: str
    roll_number: str
    date: str
    time: str
    subject: str
    faculty: str
    classroom: str
    status: str
    confidence_score: float
    liveness_verified: bool

    class Config:
        from_attributes = True


class AttendanceAnalytics(BaseModel):
    monthly_percent: float
    weekly_trends: list[dict]
    subject_wise: list[dict]
    daily_calendar: list[dict]
    heatmap: list[dict]
    predictions: list[str]
