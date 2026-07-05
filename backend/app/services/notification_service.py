import logging
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.notification import Notification
from app.models.student import Student
from app.models.assignment import Assignment, AssignmentSubmission
from app.models.subject import Enrollment

logger = logging.getLogger(__name__)


class NotificationService:
    def create_notification(
        self, db: Session, student_id: int, title: str, message: str,
        notification_type: str, channel: str = "email", recipient_contact: str = ""
    ):
        notif = Notification(
            student_id=student_id,
            recipient_type="parent",
            recipient_contact=recipient_contact,
            channel=channel,
            title=title,
            message=message,
            notification_type=notification_type,
            is_sent=True,
            sent_at=datetime.now(timezone.utc),
        )
        db.add(notif)
        db.commit()
        self._dispatch(channel, recipient_contact, title, message)
        return notif

    def _dispatch(self, channel: str, contact: str, title: str, message: str):
        logger.info(f"[{channel.upper()}] To: {contact} | {title}: {message}")

    def check_and_notify_parents(self, db: Session, student: Student):
        enrollments = db.query(Enrollment).filter(Enrollment.student_id == student.id).all()
        for enr in enrollments:
            if enr.attendance_percent < 75 and student.parent_email:
                self.create_notification(
                    db, student.id,
                    "Low Attendance Alert",
                    f"{student.name}'s attendance in {enr.subject.name} is {enr.attendance_percent:.1f}%",
                    "attendance_low", "email", student.parent_email,
                )
                if student.parent_contact:
                    self.create_notification(
                        db, student.id,
                        "Low Attendance Alert",
                        f"Attendance alert for {student.name}",
                        "attendance_low", "sms", student.parent_contact,
                    )

        overdue = db.query(Assignment).filter(
            Assignment.due_date < datetime.now().strftime("%Y-%m-%d")
        ).all()
        submitted_ids = {
            s.assignment_id for s in db.query(AssignmentSubmission).filter(
                AssignmentSubmission.student_id == student.id
            ).all()
        }
        for assignment in overdue:
            if assignment.id not in submitted_ids and student.parent_email:
                self.create_notification(
                    db, student.id,
                    "Missed Assignment",
                    f"{student.name} missed assignment: {assignment.title}",
                    "assignment_missed", "email", student.parent_email,
                )

    def notify_performance_decline(self, db: Session, student: Student, old_cgpa: float):
        if student.cgpa < old_cgpa - 0.3 and student.parent_email:
            self.create_notification(
                db, student.id,
                "Academic Performance Alert",
                f"{student.name}'s CGPA dropped from {old_cgpa} to {student.cgpa}",
                "performance_decline", "whatsapp", student.parent_contact or student.parent_email,
            )


notification_service = NotificationService()
