import os
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from io import StringIO
import csv
from app.database import get_db
from app.models.user import User, UserRole
from app.models.student import Student
from app.models.faculty import Faculty
from app.models.subject import Subject
from app.models.attendance import AttendanceRecord, AttendanceSession
from app.models.notification import Notification, AuditLog
from app.config import get_settings
from app.schemas.admin import AdminStats
from app.utils.auth import require_roles

router = APIRouter(prefix="/api/admin", tags=["Admin"])
settings = get_settings()


@router.get("/stats", response_model=AdminStats)
def admin_stats(db: Session = Depends(get_db), user: User = Depends(require_roles(UserRole.ADMIN))):
    from datetime import datetime
    today = datetime.now().strftime("%Y-%m-%d")
    face_count = 0
    if os.path.isdir(settings.FACE_DATASET_PATH):
        face_count = sum(1 for d in os.listdir(settings.FACE_DATASET_PATH) if os.path.isdir(os.path.join(settings.FACE_DATASET_PATH, d)))

    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(10).all()
    notifs = db.query(Notification).order_by(Notification.created_at.desc()).limit(10).all()

    return AdminStats(
        total_students=db.query(Student).count(),
        total_faculty=db.query(Faculty).count(),
        total_subjects=db.query(Subject).count(),
        total_attendance_today=db.query(AttendanceRecord).filter(AttendanceRecord.date == today).count(),
        active_sessions=db.query(AttendanceSession).filter(AttendanceSession.is_active == True).count(),
        face_datasets_count=face_count,
        audit_logs=[{"action": l.action, "entity": l.entity_type, "date": str(l.created_at)} for l in logs],
        recent_notifications=[{"title": n.title, "channel": n.channel, "type": n.notification_type} for n in notifs],
    )


@router.get("/export/attendance")
def export_attendance(db: Session = Depends(get_db), user: User = Depends(require_roles(UserRole.ADMIN))):
    records = db.query(AttendanceRecord).all()
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(["Student", "Date", "Time", "Subject", "Status", "Confidence"])
    for r in records:
        writer.writerow([
            r.student.name if r.student else "", r.date, r.time,
            r.subject.name if r.subject else "", r.status, r.confidence_score,
        ])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=attendance_export.csv"},
    )


@router.get("/audit-logs")
def get_audit_logs(db: Session = Depends(get_db), user: User = Depends(require_roles(UserRole.ADMIN))):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(100).all()
    return [{"id": l.id, "action": l.action, "entity_type": l.entity_type, "details": l.details, "created_at": str(l.created_at)} for l in logs]
