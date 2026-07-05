from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from io import BytesIO
import json
from app.database import get_db
from app.models.user import User, UserRole
from app.models.student import Student, StudentSemesterHistory, StudentAchievement
from app.models.subject import Enrollment
from app.models.assignment import Assignment, AssignmentSubmission
from app.schemas.student import StudentProfile, StudentDashboard
from app.services.ml_service import ml_service
from app.services.notification_service import notification_service
from app.utils.auth import get_current_user, require_roles

router = APIRouter(prefix="/api/students", tags=["Students"])


def _build_dashboard(db: Session, student: Student) -> StudentDashboard:
    enrollments = db.query(Enrollment).filter(
        Enrollment.student_id == student.id, Enrollment.status == "active"
    ).all()

    current_subjects = []
    for enr in enrollments:
        sub = enr.subject
        submitted = db.query(AssignmentSubmission).join(Assignment).filter(
            AssignmentSubmission.student_id == student.id,
            Assignment.subject_id == sub.id,
        ).count()
        total = db.query(Assignment).filter(Assignment.subject_id == sub.id).count()
        status = "completed" if submitted >= total and total > 0 else f"{submitted}/{total} done"
        current_subjects.append({
            "id": sub.id, "name": sub.name, "code": sub.code,
            "faculty_name": sub.faculty.name if sub.faculty else "TBA",
            "credits": sub.credits, "internal_marks": enr.internal_marks,
            "attendance_percent": enr.attendance_percent, "assignment_status": status,
        })

    all_assignments = db.query(Assignment).all()
    submitted_map = {
        s.assignment_id: s for s in db.query(AssignmentSubmission).filter(
            AssignmentSubmission.student_id == student.id
        ).all()
    }
    from datetime import datetime
    today = datetime.now().strftime("%Y-%m-%d")

    pending, submitted_list = [], []
    for a in all_assignments:
        sub = a.subject
        if a.id in submitted_map:
            s = submitted_map[a.id]
            submitted_list.append({
                "subject": sub.name if sub else "", "title": a.title,
                "submission_date": s.submission_date, "grade": s.grade,
                "faculty_remarks": s.faculty_remarks,
            })
        else:
            pending.append({
                "subject": sub.name if sub else "", "title": a.title,
                "due_date": a.due_date, "priority": a.priority,
                "is_overdue": a.due_date < today,
            })

    history = db.query(StudentSemesterHistory).filter(
        StudentSemesterHistory.student_id == student.id
    ).order_by(StudentSemesterHistory.semester).all()
    achievements = db.query(StudentAchievement).filter(
        StudentAchievement.student_id == student.id
    ).all()

    semester_history = []
    for h in history:
        sem_achievements = [a.title for a in achievements if a.category == f"semester_{h.semester}"]
        semester_history.append({
            "semester": h.semester, "sgpa": h.sgpa, "cgpa": h.cgpa,
            "subjects": h.subjects or [], "marks": h.marks or {},
            "attendance_percent": h.attendance_percent, "projects": h.projects or [],
            "faculty_feedback": h.faculty_feedback, "achievements": sem_achievements,
        })

    sgpa_history = [{"semester": h.semester, "sgpa": h.sgpa} for h in history]
    attendance = ml_service.attendance_analytics(db, student.id)

    return StudentDashboard(
        profile=StudentProfile.model_validate(student),
        sgpa_history=sgpa_history,
        current_subjects=current_subjects,
        pending_assignments=pending,
        submitted_assignments=submitted_list,
        attendance_analytics=attendance,
        semester_history=semester_history,
        risk_prediction=ml_service.predict_risk(db, student),
        ai_insights=ml_service.generate_insights(db, student),
        monthly_calendar=attendance["daily_calendar"],
    )
@router.get("/me/dashboard", response_model=StudentDashboard)
def get_my_dashboard(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(UserRole.STUDENT))
):
    student = db.query(Student).filter(
        Student.user_id == user.id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found"
        )

    return _build_dashboard(db, student)


@router.get("/{student_id}/dashboard", response_model=StudentDashboard)
def get_student_dashboard(
    student_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    student = db.query(Student).filter(
        Student.id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    return _build_dashboard(db, student)

@router.get("/{student_id}/transcript")
def download_transcript(student_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    history = db.query(StudentSemesterHistory).filter(
        StudentSemesterHistory.student_id == student.id
    ).order_by(StudentSemesterHistory.semester).all()

    transcript = {
        "student": {"name": student.name, "roll_number": student.roll_number, "branch": student.branch},
        "cgpa": student.cgpa,
        "semesters": [{"semester": h.semester, "sgpa": h.sgpa, "subjects": h.subjects} for h in history],
    }
    content = json.dumps(transcript, indent=2)
    return StreamingResponse(
        BytesIO(content.encode()),
        media_type="application/json",
        headers={"Content-Disposition": f"attachment; filename=transcript_{student.roll_number}.json"},
    )


@router.get("/", response_model=list[StudentProfile])
def list_students(db: Session = Depends(get_db), user: User = Depends(require_roles(UserRole.ADMIN, UserRole.FACULTY))):
    students = db.query(Student).all()
    return [StudentProfile.model_validate(s) for s in students]
