from sqlalchemy.orm import Session
from app.models.student import Student
from app.models.subject import Enrollment
from app.models.assignment import Assignment, AssignmentSubmission
from app.services.ml_service import ml_service


class ChatAssistantService:
    def process_query(self, db: Session, student: Student, query: str) -> dict:
        q = query.lower()
        response = ""
        data = {}

        if "attendance" in q:
            subject_name = self._extract_subject(q)
            enrollments = db.query(Enrollment).filter(Enrollment.student_id == student.id).all()
            if subject_name:
                for enr in enrollments:
                    if subject_name in enr.subject.name.lower():
                        response = f"Your attendance in {enr.subject.name} is {enr.attendance_percent:.1f}%."
                        data = {"subject": enr.subject.name, "attendance": enr.attendance_percent}
                        break
                if not response:
                    response = f"No enrollment found for subject matching '{subject_name}'."
            else:
                avg = sum(e.attendance_percent for e in enrollments) / max(len(enrollments), 1)
                response = f"Your overall attendance across all subjects is {avg:.1f}%."
                data = {"overall_attendance": avg}

        elif "assignment" in q or "pending" in q:
            all_assignments = db.query(Assignment).all()
            submitted = {
                s.assignment_id for s in db.query(AssignmentSubmission).filter(
                    AssignmentSubmission.student_id == student.id
                ).all()
            }
            pending = [a for a in all_assignments if a.id not in submitted]
            response = f"You have {len(pending)} pending assignment(s)."
            data = {"pending": [{"title": a.title, "due_date": a.due_date, "subject_id": a.subject_id} for a in pending]}

        elif "cgpa" in q:
            if "need" in q or "require" in q:
                target = 8.5
                for word in q.split():
                    try:
                        target = float(word)
                        break
                    except ValueError:
                        pass
                needed = max(0, (target - student.cgpa) * student.semester)
                response = (
                    f"Your current CGPA is {student.cgpa}. To reach {target} overall, "
                    f"you need approximately {needed:.2f} SGPA per remaining semester."
                )
                data = {"current_cgpa": student.cgpa, "target": target, "needed_sgpa": needed}
            else:
                response = f"Your current CGPA is {student.cgpa} with {student.credits_completed} credits completed."
                data = {"cgpa": student.cgpa, "credits": student.credits_completed}

        elif "semester" in q or "performance" in q:
            history = student.semester_history
            response = "Here is your semester-wise performance:"
            data = {"history": [{"semester": h.semester, "sgpa": h.sgpa, "cgpa": h.cgpa} for h in history]}

        elif "risk" in q:
            risk = ml_service.predict_risk(db, student)
            response = f"Your academic risk level is {risk.academic_risk}. Detention probability: {risk.detention_probability}%."
            data = risk.model_dump()

        else:
            response = (
                "I can help with: attendance queries, pending assignments, CGPA calculations, "
                "semester performance, and risk assessment. Try asking 'What is my attendance in Cloud Computing?'"
            )

        return {"query": query, "response": response, "data": data}

    def _extract_subject(self, query: str) -> str:
        subjects = [
            "machine learning", "data science", "mobile computing", "cloud computing",
            "software engineering", "cyber security", "major project",
        ]
        for s in subjects:
            if s in query:
                return s
        return ""


chat_service = ChatAssistantService()
