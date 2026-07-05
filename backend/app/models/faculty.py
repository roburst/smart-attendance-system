from sqlalchemy import Column, Integer, String, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Faculty(Base):
    __tablename__ = "faculty"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    employee_id = Column(String(50), unique=True)
    name = Column(String(200), nullable=False)
    department = Column(String(100))
    designation = Column(String(100))
    contact_number = Column(String(20))
    email = Column(String(255))
    photo_url = Column(String(500))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", backref="faculty_profile")
    subjects = relationship("Subject", back_populates="faculty")
