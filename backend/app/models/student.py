from sqlalchemy import Column, Integer, String, Float, ForeignKey, Text, DateTime, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    roll_number = Column(String(50), unique=True, index=True, nullable=False)
    registration_number = Column(String(50), unique=True)
    name = Column(String(200), nullable=False)
    photo_url = Column(String(500))
    branch = Column(String(100))
    semester = Column(Integer, default=1)
    section = Column(String(10))
    current_year = Column(Integer, default=1)
    contact_number = Column(String(20))
    email = Column(String(255))
    parent_contact = Column(String(20))
    parent_email = Column(String(255))
    cgpa = Column(Float, default=0.0)
    credits_completed = Column(Integer, default=0)
    backlogs = Column(Integer, default=0)
    academic_rank = Column(Integer)
    face_encoding = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", backref="student_profile")
    enrollments = relationship("Enrollment", back_populates="student")
    attendance_records = relationship("AttendanceRecord", back_populates="student")
    submissions = relationship("AssignmentSubmission", back_populates="student")
    semester_history = relationship("StudentSemesterHistory", back_populates="student")
    achievements = relationship("StudentAchievement", back_populates="student")


class StudentSemesterHistory(Base):
    __tablename__ = "student_semester_history"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    semester = Column(Integer, nullable=False)
    sgpa = Column(Float)
    cgpa = Column(Float)
    subjects = Column(JSON)
    marks = Column(JSON)
    attendance_percent = Column(Float)
    projects = Column(JSON)
    faculty_feedback = Column(Text)
    year = Column(Integer)

    student = relationship("Student", back_populates="semester_history")


class StudentAchievement(Base):
    __tablename__ = "student_achievements"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    title = Column(String(200))
    description = Column(Text)
    date = Column(String(50))
    category = Column(String(100))

    student = relationship("Student", back_populates="achievements")
