from app.schemas.auth import Token, LoginRequest, UserResponse
from app.schemas.student import StudentProfile, StudentDashboard, RiskPrediction, AIInsight
from app.schemas.attendance import AttendanceMarkRequest, AttendanceRecordResponse, AttendanceAnalytics
from app.schemas.assignment import AssignmentResponse, AssignmentCreate
from app.schemas.faculty import FacultyDashboard
from app.schemas.admin import AdminStats

__all__ = [
    "Token", "LoginRequest", "UserResponse", "StudentProfile", "StudentDashboard",
    "RiskPrediction", "AIInsight", "AttendanceMarkRequest", "AttendanceRecordResponse",
    "AttendanceAnalytics", "AssignmentResponse", "AssignmentCreate", "FacultyDashboard", "AdminStats",
]
