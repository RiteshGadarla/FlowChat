from sqlalchemy import Column, Integer, String, DateTime
from app.core.database import Base
from datetime import datetime

class Dataset(Base):
    __tablename__ = "datasets"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    table_name = Column(String, unique=True, index=True)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
