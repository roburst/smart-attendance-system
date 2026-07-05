from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User, UserRole
from app.models.student import Student
from app.models.attendance import AttendanceRecord, AttendanceSession
from app.models.subject import Subject
from app.models.classroom import Classroom
from app.models.faculty import Faculty
from app.schemas.attendance import AttendanceMarkRequest, AttendanceRecordResponse, AttendanceAnalytics
from app.services.face_recognition_service import face_service
from app.services.ml_service import ml_service
from app.utils.auth import get_current_user, require_roles

router = APIRouter(prefix="/api/attendance", tags=["Attendance"])


@router.post("/mark")
def mark_attendance(
    request: AttendanceMarkRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.FACULTY)),
):
    students = db.query(Student).all()
    face_service.load_student_encodings(students)

    result = face_service.recognize_face(request.image_base64, request.liveness_data)
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("message", "Recognition failed"))

    student = db.query(Student).filter(Student.id == result["student_id"]).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    subject = db.query(Subject).filter(Subject.id == request.subject_id).first()
    classroom = db.query(Classroom).filter(Classroom.id == request.classroom_id).first()
    today = datetime.now().strftime("%Y-%m-%d")
    now = datetime.now().strftime("%H:%M:%S")

    existing = db.query(AttendanceRecord).filter(
        AttendanceRecord.student_id == student.id,
        AttendanceRecord.subject_id == request.subject_id,
        AttendanceRecord.date == today,
        AttendanceRecord.session_id == request.session_id,
    ).first()
    if existing:
        return {
            "message": "Attendance already marked for this lecture",
            "duplicate": True,
            "student_id": student.id,
            "student_name": student.name,
        }

    faculty = subject.faculty if subject else None
    record = AttendanceRecord(
        student_id=student.id,
        subject_id=request.subject_id,
        session_id=request.session_id,
        faculty_id=faculty.id if faculty else None,
        classroom_id=request.classroom_id,
        date=today,
        time=now,
        status="present",
        confidence_score=result["confidence"],
        device_info=request.device_info,
        liveness_verified=result.get("liveness_verified", False),
        emotion=result.get("emotion"),
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "message": "Attendance marked successfully",
        "record": AttendanceRecordResponse(
            id=record.id,
            student_id=student.id,
            student_name=student.name,
            roll_number=student.roll_number,
            date=record.date,
            time=record.time,
            subject=subject.name if subject else "",
            faculty=faculty.name if faculty else "",
            classroom=classroom.name if classroom else "",
            status=record.status,
            confidence_score=record.confidence_score,
            liveness_verified=record.liveness_verified,
        ),
        "open_dashboard": True,
        "student_id": student.id,
    }


@router.get("/records", response_model=list[AttendanceRecordResponse])
def get_attendance_records(
    student_id: int = None,
    date: str = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(AttendanceRecord)
    if student_id:
        query = query.filter(AttendanceRecord.student_id == student_id)
    if date:
        query = query.filter(AttendanceRecord.date == date)
    records = query.order_by(AttendanceRecord.created_at.desc()).limit(100).all()
    return [
        AttendanceRecordResponse(
            id=r.id,
            student_id=r.student_id,
            student_name=r.student.name if r.student else "",
            roll_number=r.student.roll_number if r.student else "",
            date=r.date,
            time=r.time,
            subject=r.subject.name if r.subject else "",
            faculty=r.subject.faculty.name if r.subject and r.subject.faculty else "",
            classroom="",
            status=r.status,
            confidence_score=r.confidence_score or 0,
            liveness_verified=r.liveness_verified or False,
        )
        for r in records
    ]


@router.get("/analytics/{student_id}", response_model=AttendanceAnalytics)
def get_attendance_analytics(student_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    data = ml_service.attendance_analytics(db, student_id)
    return AttendanceAnalytics(**data)


@router.post("/sessions")
def create_session(
    subject_id: int, classroom_id: int, device_info: str = "webcam",
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(UserRole.ADMIN, UserRole.FACULTY)),
):
    subject = db.query(Subject).filter(Subject.id == subject_id).first()
    session = AttendanceSession(
        subject_id=subject_id,
        faculty_id=subject.faculty_id if subject else None,
        classroom_id=classroom_id,
        date=datetime.now().strftime("%Y-%m-%d"),
        start_time=datetime.now().strftime("%H:%M"),
        device_info=device_info,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return {"session_id": session.id, "message": "Attendance session started"}
