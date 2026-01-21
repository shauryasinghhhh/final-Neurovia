from sqlalchemy import Column, Integer, String, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    name = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String, nullable=False)
    education_level = Column(String, nullable=False)

    results = relationship("TestResult", back_populates="user")


class TestResult(Base):
    __tablename__ = "test_results"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))

    user = relationship("User", back_populates="results")   # 🔥 THIS WAS MISSING

    test_type = Column(String)
    score = Column(Integer)
    total = Column(Integer)
    duration_ms = Column(Integer)

    reaction_times = Column(Text)

    avg_reaction_ms = Column(Float)
    consistency = Column(Float)
    fatigue_index = Column(Float)

    recall_drop = Column(Float)
    learning_rate = Column(Float)

    focus_stability = Column(Float)
    distraction_rate = Column(Float)

    impulsivity_index = Column(Float)
    risk_bias = Column(Float)

    efficiency_score = Column(Float)
    accuracy_variance = Column(Float)

    logic_consistency = Column(Float)
    improvement_rate = Column(Float)
    completed = Column(Integer, default=0)
    status = Column(String, default="started")  # started | completed | dropped



    created_at = Column(DateTime, default=datetime.utcnow)
