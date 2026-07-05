from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Boolean, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class AttendanceSession(Base):
    __tablename__ = "attendance_sessions"

    id = Column(Integer, primary_key=True, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id"))
    faculty_id = Column(Integer, ForeignKey("faculty.id"))
    classroom_id = Column(Integer, ForeignKey("classrooms.id"))
    date = Column(String(20))
    start_time = Column(String(10))
    end_time = Column(String(10))
    is_active = Column(Boolean, default=True)
    device_info = Column(String(200))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class AttendanceRecord(Base):
    __tablename__ = "attendance_records"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    subject_id = Column(Integer, ForeignKey("subjects.id"))
    session_id = Column(Integer, ForeignKey("attendance_sessions.id"), nullable=True)
    faculty_id = Column(Integer, ForeignKey("faculty.id"), nullable=True)
    classroom_id = Column(Integer, ForeignKey("classrooms.id"), nullable=True)
    date = Column(String(20), index=True)
    time = Column(String(10))
    status = Column(String(20), default="present")
    confidence_score = Column(Float)
    device_info = Column(String(200))
    liveness_verified = Column(Boolean, default=False)
    emotion = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    student = relationship("Student", back_populates="attendance_records")
    subject = relationship("Subject", back_populates="attendance_records")
