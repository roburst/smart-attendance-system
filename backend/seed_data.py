"""Seed database with sample university data."""
import sys
import os
from datetime import datetime, timedelta
import random

sys.path.insert(0, os.path.dirname(__file__))

from app.database import SessionLocal, engine, Base
from app.models.user import User, UserRole
from app.models.student import Student, StudentSemesterHistory, StudentAchievement
from app.models.faculty import Faculty
from app.models.subject import Subject, Enrollment
from app.models.classroom import Classroom
from app.models.attendance import AttendanceRecord, AttendanceSession
from app.models.assignment import Assignment, AssignmentSubmission
from app.models.notification import AuditLog
from app.utils.auth import get_password_hash

Base.metadata.create_all(bind=engine)
db = SessionLocal()

SUBJECTS_SEM8 = [
    "Machine Learning", "Data Science", "Mobile Computing", "Cloud Computing",
    "Software Engineering", "Major Project", "Cyber Security",
]

def seed():
    if db.query(User).first():
        print("Database already seeded.")
        return

    admin = User(email="admin@university.edu", username="admin",
                 hashed_password=get_password_hash("Admin@2026#SmartAttendance"), role=UserRole.ADMIN)
    db.add(admin)

    faculty_users = []
    faculty_names = ["Dr. Rajesh Kumar", "Prof. Priya Sharma", "Dr. Amit Patel", "Prof. Sneha Reddy"]
    for i, name in enumerate(faculty_names):
        u = User(email=f"faculty{i+1}@university.edu", username=f"faculty{i+1}",
                 hashed_password=get_password_hash("Faculty@2026#SmartAttendance"), role=UserRole.FACULTY)
        db.add(u)
        db.flush()
        f = Faculty(user_id=u.id, employee_id=f"FAC{100+i}", name=name,
                    department="Computer Science", designation="Professor",
                    email=f"faculty{i+1}@university.edu")
        db.add(f)
        faculty_users.append(f)
    db.flush()

    classrooms = [
        Classroom(name="CS-101", building="Engineering Block", capacity=60, floor="1"),
        Classroom(name="CS-201", building="Engineering Block", capacity=80, floor="2"),
        Classroom(name="Lab-A", building="CS Department", capacity=40, floor="3"),
    ]
    for c in classrooms:
        db.add(c)
    db.flush()

    subjects = []
    for i, name in enumerate(SUBJECTS_SEM8):
        s = Subject(code=f"CS8{i+1:02d}", name=name, credits=3 if name != "Major Project" else 6,
                    semester=8, faculty_id=faculty_users[i % len(faculty_users)].id, branch="CSE")
        db.add(s)
        subjects.append(s)
    db.flush()

    students_data = [
        ("CS2021001", "Arjun Mehta", 8.2, 1),
        ("CS2021002", "Priya Nair", 7.8, 2),
        ("CS2021003", "Rahul Singh", 6.5, 3),
        ("CS2021004", "Ananya Gupta", 9.1, 1),
        ("CS2021005", "Vikram Joshi", 7.2, 4),
    ]

    for roll, name, cgpa, rank in students_data:
        uname = roll.lower()
        u = User(email=f"{uname}@student.edu", username=uname,
                 hashed_password=get_password_hash("Student@2026#SmartAttendance"), role=UserRole.STUDENT)
        db.add(u)
        db.flush()
        st = Student(
            user_id=u.id, roll_number=roll, registration_number=f"REG{roll}",
            name=name, branch="Computer Science", semester=8, section="A",
            current_year=4, contact_number=f"98{random.randint(10000000,99999999)}",
            email=f"{uname}@student.edu", parent_contact=f"97{random.randint(10000000,99999999)}",
            parent_email=f"parent.{uname}@email.com", cgpa=cgpa, credits_completed=140,
            backlogs=1 if cgpa < 7 else 0, academic_rank=rank,
            photo_url=f"https://api.dicebear.com/7.x/avataaars/svg?seed={name}",
        )
        db.add(st)
        db.flush()

        for sub in subjects:
            att = random.uniform(65, 98)
            marks = random.uniform(55, 95)
            db.add(Enrollment(student_id=st.id, subject_id=sub.id,
                              internal_marks=round(marks, 1), attendance_percent=round(att, 1)))

        for sem in range(1, 9):
            sgpa = round(cgpa + random.uniform(-0.5, 0.5), 2)
            db.add(StudentSemesterHistory(
                student_id=st.id, semester=sem, sgpa=sgpa, cgpa=round(cgpa * sem / 8, 2),
                subjects=[f"Subject {j+1}" for j in range(6)],
                marks={f"Subject {j+1}": random.randint(60, 95) for j in range(6)},
                attendance_percent=round(random.uniform(70, 95), 1),
                projects=[f"Project Sem {sem}"],
                faculty_feedback="Good performance" if sgpa > 7 else "Needs improvement",
                year=min(4, (sem + 1) // 2),
            ))

        if cgpa > 8:
            db.add(StudentAchievement(student_id=st.id, title="Dean's List",
                                      description="Academic excellence", date="2024", category="semester_7"))

        for day_offset in range(30):
            d = (datetime.now() - timedelta(days=day_offset)).strftime("%Y-%m-%d")
            if random.random() > 0.2:
                sub = random.choice(subjects)
                db.add(AttendanceRecord(
                    student_id=st.id, subject_id=sub.id, classroom_id=random.choice(classrooms).id,
                    faculty_id=sub.faculty_id, date=d,
                    time=f"{random.randint(9,16):02d}:{random.randint(0,59):02d}:00",
                    status="present" if random.random() > 0.15 else "absent",
                    confidence_score=round(random.uniform(0.75, 0.99), 2),
                    liveness_verified=True,
                ))

    for sub in subjects[:3]:
        db.add(Assignment(subject_id=sub.id, faculty_id=sub.faculty_id,
                          title=f"Assignment 1 - {sub.name}",
                          description=f"Complete the {sub.name} assignment",
                          due_date=(datetime.now() + timedelta(days=random.randint(-5, 14))).strftime("%Y-%m-%d"),
                          priority=random.choice(["low", "medium", "high"])))

    db.add(AttendanceSession(subject_id=subjects[0].id, faculty_id=subjects[0].faculty_id,
                             classroom_id=classrooms[0].id, date=datetime.now().strftime("%Y-%m-%d"),
                             start_time="09:00", is_active=True, device_info="CAM-CS101"))

    db.add(AuditLog(user_id=1, action="SYSTEM_INIT", entity_type="system",
                    details={"message": "Database seeded successfully"}))

    db.commit()
    print("Database seeded successfully!")
    print("\nDemo Credentials:")
    print("  Admin:   admin / Admin@2026#SmartAttendance")
    print("  Faculty: faculty1 / Faculty@2026#SmartAttendance")
    print("  Student: cs2021001 / Student@2026#SmartAttendance")

if __name__ == "__main__":
    seed()
