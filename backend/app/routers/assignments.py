from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User, UserRole
from app.models.assignment import Assignment, AssignmentSubmission
from app.models.faculty import Faculty
from app.schemas.assignment import AssignmentCreate, AssignmentResponse
from app.utils.auth import get_current_user, require_roles

router = APIRouter(prefix="/api/assignments", tags=["Assignments"])


@router.get("/", response_model=list[AssignmentResponse])
def list_assignments(student_id: int = None, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    assignments = db.query(Assignment).all()
    today = datetime.now().strftime("%Y-%m-%d")
    submitted = set()
    if student_id:
        submitted = {
            s.assignment_id for s in db.query(AssignmentSubmission).filter(
                AssignmentSubmission.student_id == student_id
            ).all()
        }

    result = []
    for a in assignments:
        sub = a.subject
        sub_record = None
        if student_id and a.id in submitted:
            sub_record = db.query(AssignmentSubmission).filter(
                AssignmentSubmission.assignment_id == a.id,
                AssignmentSubmission.student_id == student_id,
            ).first()
        result.append(AssignmentResponse(
            id=a.id, subject_id=a.subject_id,
            subject_name=sub.name if sub else "",
            title=a.title, description=a.description,
            due_date=a.due_date, priority=a.priority, max_marks=a.max_marks,
            status="submitted" if sub_record else "pending",
            grade=sub_record.grade if sub_record else None,
            faculty_remarks=sub_record.faculty_remarks if sub_record else None,
            submission_date=sub_record.submission_date if sub_record else None,
            is_overdue=a.due_date < today and not sub_record,
        ))
    return result


@router.post("/", response_model=AssignmentResponse)
def create_assignment(
    data: AssignmentCreate, db: Session = Depends(get_db),
    user: User = Depends(require_roles(UserRole.FACULTY, UserRole.ADMIN)),
):
    faculty = db.query(Faculty).filter(Faculty.user_id == user.id).first()
    assignment = Assignment(
        subject_id=data.subject_id,
        faculty_id=faculty.id if faculty else None,
        title=data.title,
        description=data.description,
        due_date=data.due_date,
        priority=data.priority,
        max_marks=data.max_marks,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    sub = assignment.subject
    return AssignmentResponse(
        id=assignment.id, subject_id=assignment.subject_id,
        subject_name=sub.name if sub else "", title=assignment.title,
        description=assignment.description, due_date=assignment.due_date,
        priority=assignment.priority, max_marks=assignment.max_marks,
    )


@router.post("/{assignment_id}/submit")
def submit_assignment(
    assignment_id: int, student_id: int, file_url: str = "",
    db: Session = Depends(get_db), user: User = Depends(get_current_user),
):
    submission = AssignmentSubmission(
        assignment_id=assignment_id,
        student_id=student_id,
        submission_date=datetime.now().strftime("%Y-%m-%d"),
        status="submitted",
        file_url=file_url,
    )
    db.add(submission)
    db.commit()
    return {"message": "Assignment submitted successfully"}
