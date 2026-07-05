from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Subject(Base):
    __tablename__ = "subjects"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(20), unique=True)
    name = Column(String(200), nullable=False)
    credits = Column(Integer, default=3)
    semester = Column(Integer)
    faculty_id = Column(Integer, ForeignKey("faculty.id"))
    branch = Column(String(100))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    faculty = relationship("Faculty", back_populates="subjects")
    enrollments = relationship("Enrollment", back_populates="subject")
    assignments = relationship("Assignment", back_populates="subject")
    attendance_records = relationship("AttendanceRecord", back_populates="subject")


class Enrollment(Base):
    __tablename__ = "enrollments"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    subject_id = Column(Integer, ForeignKey("subjects.id"))
    internal_marks = Column(Float, default=0.0)
    attendance_percent = Column(Float, default=100.0)
    grade = Column(String(5))
    status = Column(String(20), default="active")

    student = relationship("Student", back_populates="enrollments")
    subject = relationship("Subject", back_populates="enrollments")
