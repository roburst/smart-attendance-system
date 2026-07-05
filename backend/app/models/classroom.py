from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from app.database import Base


class Classroom(Base):
    __tablename__ = "classrooms"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    building = Column(String(100))
    capacity = Column(Integer, default=60)
    floor = Column(String(20))
    device_id = Column(String(100))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
