import numpy as np
from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session
from app.models.student import Student
from app.models.attendance import AttendanceRecord
from app.models.assignment import Assignment, AssignmentSubmission
from app.models.subject import Enrollment
from app.schemas.student import RiskPrediction, AIInsight


class MLAnalyticsService:
    def predict_risk(self, db: Session, student: Student) -> RiskPrediction:
        enrollments = db.query(Enrollment).filter(Enrollment.student_id == student.id).all()
        avg_attendance = np.mean([e.attendance_percent for e in enrollments]) if enrollments else 75.0
        avg_marks = np.mean([e.internal_marks for e in enrollments]) if enrollments else 60.0

        submissions = db.query(AssignmentSubmission).filter(
            AssignmentSubmission.student_id == student.id
        ).all()
        total_assignments = db.query(Assignment).count()
        completion_rate = len(submissions) / max(total_assignments, 1) * 100

        attendance_records = db.query(AttendanceRecord).filter(
            AttendanceRecord.student_id == student.id
        ).count()

        risk_score = 0.0
        factors = []

        if avg_attendance < 75:
            risk_score += 0.35
            factors.append(f"Low average attendance: {avg_attendance:.1f}%")
        if avg_marks < 50:
            risk_score += 0.25
            factors.append(f"Low internal marks: {avg_marks:.1f}")
        if student.backlogs > 0:
            risk_score += 0.2 * min(student.backlogs, 3)
            factors.append(f"{student.backlogs} backlog(s)")
        if completion_rate < 70:
            risk_score += 0.15
            factors.append(f"Assignment completion: {completion_rate:.0f}%")
        if student.cgpa < 6.0:
            risk_score += 0.15
            factors.append(f"CGPA below 6.0: {student.cgpa}")

        risk_score = min(risk_score, 1.0)
        if risk_score < 0.3:
            academic_risk = "Low Risk"
        elif risk_score < 0.6:
            academic_risk = "Medium Risk"
        else:
            academic_risk = "High Risk"

        detention_prob = max(0, (75 - avg_attendance) / 75) * 100
        expected_sgpa = min(10.0, student.cgpa + (avg_marks - 60) / 100 + (avg_attendance - 75) / 200)
        placement_readiness = min(100, (student.cgpa * 10) + (avg_attendance * 0.2) + (completion_rate * 0.1))

        return RiskPrediction(
            academic_risk=academic_risk,
            attendance_risk=round(100 - avg_attendance, 1),
            detention_probability=round(detention_prob, 1),
            expected_sgpa=round(expected_sgpa, 2),
            expected_cgpa=round((student.cgpa + expected_sgpa) / 2, 2),
            placement_readiness=round(placement_readiness, 1),
            scholarship_eligible=student.cgpa >= 8.0 and avg_attendance >= 85,
            factors=factors or ["All metrics within acceptable range"],
        )

    def generate_insights(self, db: Session, student: Student) -> AIInsight:
        insights = []
        predictions = []
        recommendations = []

        enrollments = db.query(Enrollment).filter(Enrollment.student_id == student.id).all()
        for enr in enrollments:
            if enr.attendance_percent < 75:
                weeks_to_detention = max(1, int((75 - enr.attendance_percent) / 3))
                subject = enr.subject
                predictions.append(
                    f"At current attendance rate, student may fall below 75% in "
                    f"{subject.name if subject else 'subject'} within {weeks_to_detention} weeks."
                )

        if student.cgpa >= 8.0:
            insights.append("Strong performance in technical subjects.")
        if student.backlogs > 0:
            insights.append(f"Has {student.backlogs} backlog(s) requiring attention.")
            recommendations.append("Schedule remedial sessions for backlog subjects.")

        low_attendance_subjects = [e for e in enrollments if e.attendance_percent < 80]
        if low_attendance_subjects:
            insights.append(
                f"Attendance dropped in {len(low_attendance_subjects)} subject(s) compared to ideal 85%+."
            )
            recommendations.append("Increase class participation and punctuality.")

        submissions = db.query(AssignmentSubmission).filter(
            AssignmentSubmission.student_id == student.id
        ).count()
        if submissions > 5:
            insights.append("Assignment completion rate shows positive trend.")

        if student.cgpa < 7.0:
            recommendations.append("Focus on theoretical subjects to improve CGPA.")
        if not recommendations:
            recommendations.append("Maintain current academic performance trajectory.")

        return AIInsight(insights=insights, predictions=predictions, recommendations=recommendations)

    def attendance_analytics(self, db: Session, student_id: int) -> dict:
        records = db.query(AttendanceRecord).filter(
            AttendanceRecord.student_id == student_id
        ).order_by(AttendanceRecord.date.desc()).all()

        monthly_present = sum(1 for r in records if r.status == "present")
        monthly_total = max(len(records), 1)
        monthly_percent = round(monthly_present / monthly_total * 100, 1)

        subject_stats = {}
        for r in records:
            key = r.subject.name if r.subject else "Unknown"
            if key not in subject_stats:
                subject_stats[key] = {"present": 0, "total": 0}
            subject_stats[key]["total"] += 1
            if r.status == "present":
                subject_stats[key]["present"] += 1

        subject_wise = [
            {"subject": k, "percent": round(v["present"] / v["total"] * 100, 1)}
            for k, v in subject_stats.items()
        ]

        weekly = {}
        for r in records[:30]:
            week = r.date[:7] if r.date else "unknown"
            weekly[week] = weekly.get(week, 0) + (1 if r.status == "present" else 0)
        weekly_trends = [{"week": k, "present": v} for k, v in sorted(weekly.items())]

        calendar = []
        for r in records[:31]:
            calendar.append({
                "date": r.date,
                "status": r.status,
                "subject": r.subject.name if r.subject else "",
            })

        heatmap = []
        for i in range(7):
            day_records = [r for r in records if r.date and datetime.strptime(r.date, "%Y-%m-%d").weekday() == i]
            heatmap.append({
                "day": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i],
                "value": len([r for r in day_records if r.status == "present"]),
            })

        predictions = []
        for sw in subject_wise:
            if sw["percent"] < 80:
                predictions.append(
                    f"Warning: {sw['subject']} attendance at {sw['percent']}% - risk of falling below 75%"
                )

        return {
            "monthly_percent": monthly_percent,
            "weekly_trends": weekly_trends,
            "subject_wise": subject_wise,
            "daily_calendar": calendar,
            "heatmap": heatmap,
            "predictions": predictions,
        }


ml_service = MLAnalyticsService()
