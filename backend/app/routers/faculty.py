from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User, UserRole
from app.models.faculty import Faculty
from app.models.subject import Subject, Enrollment
from app.models.attendance import AttendanceRecord
from app.models.assignment import Assignment
from app.models.student import Student
from app.schemas.faculty import FacultyDashboard
from app.utils.auth import require_roles

router = APIRouter(prefix="/api/faculty", tags=["Faculty"])


@router.get("/dashboard", response_model=FacultyDashboard)
def faculty_dashboard(db: Session = Depends(get_db), user: User = Depends(require_roles(UserRole.FACULTY))):
    faculty = db.query(Faculty).filter(Faculty.user_id == user.id).first()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty profile not found")

    subjects = db.query(Subject).filter(Subject.faculty_id == faculty.id).all()
    subject_data = []
    weak_students = []
    attendance_reports = []

    for sub in subjects:
        enrollments = db.query(Enrollment).filter(Enrollment.subject_id == sub.id).all()
        avg_att = sum(e.attendance_percent for e in enrollments) / max(len(enrollments), 1)
        avg_marks = sum(e.internal_marks for e in enrollments) / max(len(enrollments), 1)
        subject_data.append({
            "id": sub.id, "name": sub.name, "students": len(enrollments),
            "avg_attendance": round(avg_att, 1), "avg_marks": round(avg_marks, 1),
        })
        for enr in enrollments:
            if enr.attendance_percent < 75 or enr.internal_marks < 40:
                student = db.query(Student).filter(Student.id == enr.student_id).first()
                if student:
                    weak_students.append({
                        "student_id": student.id, "name": student.name,
                        "roll_number": student.roll_number, "subject": sub.name,
                        "attendance": enr.attendance_percent, "marks": enr.internal_marks,
                    })

        records = db.query(AttendanceRecord).filter(AttendanceRecord.subject_id == sub.id).limit(20).all()
        for r in records:
            attendance_reports.append({
                "date": r.date, "student": r.student.name if r.student else "",
                "status": r.status, "subject": sub.name,
            })

    assignments = db.query(Assignment).filter(Assignment.faculty_id == faculty.id).limit(10).all()

    return FacultyDashboard(
        faculty_id=faculty.id, name=faculty.name, department=faculty.department or "",
        subjects=subject_data,
        class_analytics={"total_subjects": len(subjects), "weak_student_count": len(weak_students)},
        weak_students=weak_students[:10],
        attendance_reports=attendance_reports[:20],
        recent_assignments=[{"id": a.id, "title": a.title, "due_date": a.due_date} for a in assignments],
    )
