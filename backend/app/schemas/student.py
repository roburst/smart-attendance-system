from pydantic import BaseModel
from typing import Optional


class SubjectEnrollment(BaseModel):
    id: int
    name: str
    code: str
    faculty_name: str
    credits: int
    internal_marks: float
    attendance_percent: float
    assignment_status: str

    class Config:
        from_attributes = True


class SemesterHistoryItem(BaseModel):
    semester: int
    sgpa: float
    cgpa: float
    subjects: list
    marks: dict
    attendance_percent: float
    projects: list
    faculty_feedback: Optional[str]
    achievements: list


class StudentProfile(BaseModel):
    id: int
    photo_url: Optional[str]
    name: str
    roll_number: str
    registration_number: Optional[str]
    branch: str
    semester: int
    section: str
    current_year: int
    contact_number: Optional[str]
    email: Optional[str]
    parent_contact: Optional[str]
    cgpa: float
    credits_completed: int
    backlogs: int
    academic_rank: Optional[int]

    class Config:
        from_attributes = True


class RiskPrediction(BaseModel):
    academic_risk: str
    attendance_risk: float
    detention_probability: float
    expected_sgpa: float
    expected_cgpa: float
    placement_readiness: float
    scholarship_eligible: bool
    factors: list[str]


class AIInsight(BaseModel):
    insights: list[str]
    predictions: list[str]
    recommendations: list[str]


class StudentDashboard(BaseModel):
    profile: StudentProfile
    sgpa_history: list[dict]
    current_subjects: list[SubjectEnrollment]
    pending_assignments: list[dict]
    submitted_assignments: list[dict]
    attendance_analytics: dict
    semester_history: list[SemesterHistoryItem]
    risk_prediction: RiskPrediction
    ai_insights: AIInsight
    monthly_calendar: list[dict]
