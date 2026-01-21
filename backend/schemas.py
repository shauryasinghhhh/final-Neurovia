from pydantic import BaseModel, Field, validator
from typing import Optional, List


# ---------- AUTH ----------

class SignupRequest(BaseModel):
    email: str
    password: str = Field(min_length=6)
    name: str = Field(min_length=2)
    phone: str = Field(min_length=10, max_length=10)
    age: int = Field(ge=10, le=100)
    gender: str
    education_level: str

    @validator("email")
    def email_must_be_com(cls, v):
        if not v.endswith(".com"):
            raise ValueError("Only .com email addresses are allowed")
        return v


class LoginRequest(BaseModel):
    email: str
    password: str

    @validator("email")
    def email_must_be_com(cls, v):
        if not v.endswith(".com"):
            raise ValueError("Only .com email addresses are allowed")
        return v


# ---------- TEST RESULTS ----------

class TestResultCreate(BaseModel):
    test_type: str

    score: Optional[int] = None   # ✅ optional
    total: Optional[int] = None   # ✅ optional
    duration_ms: Optional[int] = None

    reaction_times: Optional[List[int]] = None

    recall_drop: Optional[float] = None
    learning_rate: Optional[float] = None
    focus_stability: Optional[float] = None
    distraction_rate: Optional[float] = None
    impulsivity_index: Optional[float] = None
    risk_bias: Optional[float] = None
    efficiency_score: Optional[float] = None
    accuracy_variance: Optional[float] = None
    logic_consistency: Optional[float] = None
    improvement_rate: Optional[float] = None

# ---------- ANALYTICS ----------

class AnalyticsResponse(BaseModel):
    completion: dict
    reaction_drift: List[float]
    reaction_trend: List[float]
    cognitive_health: int
