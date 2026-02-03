from fastapi import FastAPI, Depends, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from analysis.analytics_service import get_reaction_trend, get_reaction_drift
from analysis.cognitive_predictor import  safe_predict
from analysis.feature_engineering import reaction_features, decision_features, overall_features
from analysis.comprehensive_analysis import analyze_user


from pydantic import BaseModel


import numpy as np



import json, statistics

from database import SessionLocal, engine, Base
from models import User, TestResult
from schemas import LoginRequest, SignupRequest, TestResultCreate
from auth import verify_password, create_token, hash_password, decode_token

app = FastAPI(title="Neurovia Backend")
security = HTTPBearer()

Base.metadata.create_all(bind=engine)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- DB ----------

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
class ProfileSchema(BaseModel):
    age: int
    gender: str
    education_level: str
    region: str



# ---------- AUTH ----------

@app.post("/signup")
def signup(user: SignupRequest = Body(...), db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    u = User(
        email=user.email,
        hashed_password=hash_password(user.password),
        name=user.name,
        phone=user.phone,
        age=user.age,
        gender=user.gender,
        education_level=user.education_level
    )

    db.add(u)
    db.commit()
    return {"message": "Account created"}
@app.post("/login")
def login(user: LoginRequest = Body(...), db: Session = Depends(get_db)):
    u = db.query(User).filter(User.email == user.email).first()

    if not u or not verify_password(user.password, u.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    return {"access_token": create_token(u.email)}





@app.post("/submit-result")
def submit_result(
    result: TestResultCreate,
    db: Session = Depends(get_db),
    cred: HTTPAuthorizationCredentials = Depends(security)
):
    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=401, detail="User not resolved")

    # 🔒 find ACTIVE started test
    r = (
        db.query(TestResult)
        .filter(
            TestResult.user_id == user.id,
            TestResult.test_type == result.test_type,
            TestResult.status == "started"
        )
        .order_by(TestResult.created_at.desc())
        .first()
    )

    if not r:
        raise HTTPException(
            status_code=400,
            detail="No active started test to complete"
        )

    # ✅ TRANSITION: started → completed
    r.status = "completed"
    r.completed = 1
    r.score = result.score
    r.total = result.total
    r.duration_ms = result.duration_ms

    if result.test_type == "reaction" and result.reaction_times:
        r.avg_reaction_ms = sum(result.reaction_times) / len(result.reaction_times)

    db.commit()
    return {"status": "saved"}







# ---------- INSIGHTS ----------
@app.get("/insights")
def insights(db: Session = Depends(get_db),
             cred: HTTPAuthorizationCredentials = Depends(security)):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user_anomalies = analyze_user(user.id)

    summary = {}

    for test_type in ["reaction", "memory", "attention", "decision", "problem", "reasoning"]:

     
        tests = db.query(TestResult).filter(
              TestResult.user_id == user.id,
              TestResult.test_type == test_type,
              TestResult.status == "completed",
              TestResult.score.isnot(None),
              TestResult.total > 0
          ).order_by(TestResult.created_at).all()


        if not tests:
            continue

       
        total_score = sum(t.score for t in tests)
        total_total = sum(t.total for t in tests)
        avg_pct = (total_score / total_total) * 100


       
         # keep simple for now
        ratios = [t.score / t.total for t in tests]

        if len(ratios) < 2:
            trend = "Not enough data"
        else:
            change = ratios[-1] - ratios[0]

            if change > 0.05:
                 trend = "Improving"
            elif change < -0.05:
                 trend = "Declining"
            else:
                 trend = "Stable"


        summary[test_type] = {               # ✅ FIXED
            "attempts": len(tests),
            # "attempts": sum(1 for t in tests if t.status == "completed"),

            "average_score": round(avg_pct, 2),
            "trend": trend,
            "status": (
                "Excellent" if avg_pct >= 70
                else "Moderate" if avg_pct >= 40
                else "Needs Attention"
            ),
            "is_anomaly": user_anomalies.get(test_type, {}).get("is_anomaly", False)
        }

        if test_type == "reaction":
            summary[test_type].update({
                "avg_reaction_ms": tests[-1].avg_reaction_ms,
                "consistency": tests[-1].consistency,
                "fatigue_index": tests[-1].fatigue_index
            })

        if test_type == "memory":
            summary[test_type].update({      # ✅ FIXED (was test)
                "recall_drop": tests[-1].recall_drop,
                "learning_rate": tests[-1].learning_rate
            })

    return summary

# @app.get("/insights")
# def insights(db: Session = Depends(get_db), cred: HTTPAuthorizationCredentials = Depends(security)):
#     email = decode_token(cred.credentials)
#     user = db.query(User).filter(User.email == email).first()
#     if not user:
#         raise HTTPException(status_code=404, detail="User not found")

#     user_anomalies = analyze_user(user.id)

#     summary = {}

#     for test_type in ["reaction", "memory", "attention", "decision", "problem", "reasoning"]:
#         tests = db.query(TestResult).filter(
#             TestResult.user_id == user.id,
#             TestResult.test_type == test
#         ).order_by(TestResult.created_at).all()

#         if not tests:
#             continue

        # ✅ SAFE score handling (prevents your crash)
        # scores = [t.score for t in tests if t.score is not None]
        # totals = [t.total for t in tests if t.total]

        # ---- Safe Trend Calculation ----
        # if len(scores) < 2:
        #     trend = "Stable"
        # else:
        #     trend = (
        #         "Improving" if scores[-1] > scores[0]
        #         else "Declining" if scores[-1] < scores[0]
        #         else "Stable"
        #     )

        # ---- Safe Average Percentage ----
        # if scores and sum(totals) > 0:
        #     avg_pct = (sum(scores) / sum(totals)) * 100
        # else:
        #     avg_pct = 0
    #     valid = [
    #         t for t in test_type
    #         if t.score is not None and t.total and t.total > 0
    #     ]
    #     if valid:
            
    #         total_score = sum(t.score for t in valid)
    #         total_total = sum(t.total for t in valid)
    #         avg_pct = (total_score / total_total) * 100
    #     else:
    #         avg_pct = 0

    #     summary[test_type] = {
    #         "attempts": len(tests),
    #         "average_score": round(avg_pct, 2),
    #         "trend": trend,
    #         "status": (
    #             "Excellent" if avg_pct >= 70
    #             else "Moderate" if avg_pct >= 40
    #             else "Needs Attention"
    #         ),
    #         "is_anomaly": user_anomalies.get(test_type, {}).get("is_anomaly", False)
    #     }

    #     if test_type == "reaction":
    #         summary[test_type].update({
    #             "avg_reaction_ms": tests[-1].avg_reaction_ms,
    #             "consistency": tests[-1].consistency,
    #             "fatigue_index": tests[-1].fatigue_index
    #         })

    #     if test_type == "memory":
    #         summary[test].update({
    #             "recall_drop": tests[-1].recall_drop,
    #             "learning_rate": tests[-1].learning_rate
    #         })

    # return summary

@app.get("/results")
def get_results(db: Session = Depends(get_db),
                cred: HTTPAuthorizationCredentials = Depends(security)):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid user")

    results = db.query(TestResult).filter(
        TestResult.user_id == user.id
    ).order_by(TestResult.created_at.desc()).all()

    return [{
        "test_type": r.test_type,
        "score": r.score,
        "total": r.total,
        "created_at": r.created_at
    } for r in results]
@app.get("/analytics")
def analytics(db: Session = Depends(get_db),
              cred: HTTPAuthorizationCredentials = Depends(security)):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid user")

    tests = db.query(TestResult).filter(TestResult.user_id == user.id).all()

    # ---- Completion Count ----
    completion = {t: 0 for t in ["reaction","memory","attention","decision","problem","reasoning"]}
    for x in tests:
        completion[x.test_type] += 1

    # ---- DROPOUT ANALYSIS (FINAL CLEAN VERSION) ----
    # ---- DROPOUT ANALYSIS (FIXED: COMPLETED & DROPPED SWAPPED) ----
    # ---- DROPOUT ANALYSIS (FIXED LOGIC) ----
    started = {t: 0 for t in ["reaction","memory","attention","decision","problem","reasoning"]}
    completed = {t: 0 for t in ["reaction","memory","attention","decision","problem","reasoning"]}
    dropped = {t: 0 for t in ["reaction","memory","attention","decision","problem","reasoning"]}

    for x in tests:
        started[x.test_type] += 1

        if x.status == "completed":
            completed[x.test_type] += 1
        elif x.status == "dropped":
            dropped[x.test_type] += 1
    





    dropout = {}
    for t in started:
        rate = (dropped[t] / started[t]) * 100 if started[t] > 0 else 0
        dropout[t] = {
          "started": started[t],
          "completed": completed[t],
          "dropped": dropped[t],
          "dropout_rate": round(rate, 2)
    }




    # ---- Reaction Analytics ----
    reaction_trend = get_reaction_trend(db)
    reaction_drift = get_reaction_drift(db)

    # ---- Cognitive Health Index (0–100) ----
    scores = [
        x.score / x.total
       for x in tests
       if x.total is not None and x.total > 0 and x.score is not None
]

    cognitive_health = int((sum(scores)/len(scores)) * 100) if scores else 0

    return {
        "completion": completion,
        "dropout": dropout,
        "reaction_drift": reaction_drift,
        "reaction_trend": reaction_trend,
        "cognitive_health": cognitive_health
    }

@app.get("/profile")
def get_profile(db: Session = Depends(get_db),
                cred: HTTPAuthorizationCredentials = Depends(security)):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid user")

    return {
        "age": user.age or "",
        "gender": user.gender or "",
        "education_level": user.education_level or "",
        "region": getattr(user, "region", "")
    }


@app.post("/profile")
def save_profile(profile: ProfileSchema,
                 db: Session = Depends(get_db),
                 cred: HTTPAuthorizationCredentials = Depends(security)):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid user")

    user.age = profile.age
    user.gender = profile.gender
    user.education_level = profile.education_level

    if hasattr(user, "region"):
        user.region = profile.region

    db.commit()
    return {"status": "profile saved"}

   


@app.get("/ai-prediction")
def ai_prediction(db: Session = Depends(get_db),
                  cred: HTTPAuthorizationCredentials = Depends(security)):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid user")

    tests = db.query(TestResult)\
        .filter(TestResult.user_id == user.id, TestResult.total > 0)\
        .order_by(TestResult.created_at.desc())\
        .limit(10).all()

    if len(tests) < 5:
        return {"prediction": "Not enough data"}

    scores = [t.score / t.total for t in tests if t.total > 0]

    trend = scores[-1] - scores[0] 
    completion_rate = len(tests) / 10 
    stability = float(np.std(scores)) 

    pred, confidence = safe_predict([trend * 100, stability * 100, completion_rate])
    return {
        "prediction": "Likely to Improve" if pred == 1 else "Risk of Decline",
         "confidence": round(confidence * 100, 2)
    }

@app.get("/ai-prediction-test")
def ai_prediction_test(db: Session = Depends(get_db)):

    tests = db.query(TestResult)\
              .filter(TestResult.test_type == "reaction")\
              .order_by(TestResult.created_at.desc())\
              .limit(10).all()

    rts = [t.avg_reaction_ms for t in tests if t.avg_reaction_ms]

    if len(rts) < 5:
        return {"prediction": "Not enough data"}

    slope = rts[-1] - rts[0]
    stability = float(np.std(rts))

    if slope > 80 or stability > 120:
        return {"prediction": "Risk of Decline"}
    else:
        return {"prediction": "Likely to Improve"}


# @app.get("/ai/reaction-insight")
# def reaction_insight(db: Session = Depends(get_db),
#                      cred: HTTPAuthorizationCredentials = Depends(security)):

#     email = decode_token(cred.credentials)
#     user = db.query(User).filter(User.email == email).first()

#     tests = db.query(TestResult)\
#         .filter(TestResult.user_id == user.id,
#                 TestResult.test_type == "reaction")\
#         .order_by(TestResult.created_at.desc())\
#         .limit(10).all()

#     feats = reaction_features(tests)

#     if not feats:
#         return {"insight": "Not enough data yet"}

#     if feats["trend"] < 0:
#         msg = "Your reaction speed is getting slower."
#     else:
#         msg = "Your reaction speed is improving."

#     if feats["stability"] > 120:
#         msg += " Consistency is low — fatigue may be affecting performance."

#     return {
#         "insight": msg,
#         "avg_speed": feats["avg_speed"],
#         "stability": feats["stability"]
#     }
@app.get("/ai/decision-insight")
def decision_insight(
    db: Session = Depends(get_db),
    cred: HTTPAuthorizationCredentials = Depends(security)
):

    email = decode_token(cred.credentials)

    user = db.query(User).filter(User.email == email).first()

    if not user:
        return {
            "insight": "User not found — please re-login.",
            "avg_impulsivity": None,
            "avg_risk_bias": None
        }

    tests = (
        db.query(TestResult)
        .filter(
            TestResult.user_id == user.id,
            TestResult.test_type == "decision",
            TestResult.impulsivity_index.isnot(None)
        )
        .order_by(TestResult.created_at.desc())
        .limit(5)
        .all()
    )

    if not tests:
        return {
            "insight": "No decision tests found yet.",
            "avg_impulsivity": None,
            "avg_risk_bias": None
        }

    # ---- Extract valid values ----
    imp_vals = [t.impulsivity_index for t in tests if t.impulsivity_index is not None]
    risk_vals = [t.risk_bias for t in tests if t.risk_bias is not None]

    if not imp_vals:
        return {
            "insight": "Not enough valid decision data yet.",
            "avg_impulsivity": None,
            "avg_risk_bias": None
        }

    avg_imp = float(np.mean(imp_vals))
    avg_risk = float(np.mean(risk_vals)) if risk_vals else None

    # ---- Human-friendly interpretation ----
    if avg_imp > 0.7:
        insight = "High impulsivity — you strongly prefer immediate rewards."
    elif avg_imp > 0.4:
        insight = "Balanced decision-making with moderate patience."
    else:
        insight = "Very patient — you tend to prefer long-term rewards."

    return {
        "insight": insight,
        "avg_impulsivity": round(avg_imp, 2),
        "avg_risk_bias": round(avg_risk, 2) if avg_risk is not None else None
    }
@app.get("/ai/overall-health")
def overall_health(
    db: Session = Depends(get_db),
    cred: HTTPAuthorizationCredentials = Depends(security)
):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid user")

    tests = (
        db.query(TestResult)
        .filter(TestResult.user_id == user.id, TestResult.total > 0)
        .order_by(TestResult.created_at.desc())
        .limit(10)
        .all()
    )

    feats = overall_features(tests)

    if not feats:
        return {"status": "Not enough data"}

    # ✅ FIX — unpack both values
    pred, confidence = safe_predict(feats)

    health = int(feats[0] * 100)

    return {
        "cognitive_health": health,
        "prediction": "Likely to Improve" if pred == 1 else "Risk of Decline",
        "confidence": round(confidence * 100, 2)
    }

# @app.get("/ai/overall-health")
# def overall_health(db: Session = Depends(get_db),
#                    cred: HTTPAuthorizationCredentials = Depends(security)):

#     email = decode_token(cred.credentials)
#     user = db.query(User).filter(User.email == email).first()

#     tests = db.query(TestResult)\
#         .filter(TestResult.user_id == user.id, TestResult.total > 0)\
#         .order_by(TestResult.created_at.desc())\
#         .limit(10).all()

#     feats = overall_features(tests)

#     if not feats:
#         return {"status": "Not enough data"}

#     pred = safe_predict(feats)

#     health = int(feats[0] * 100)

#     return {
#         "cognitive_health": health,
#         "prediction": "Likely to Improve" if pred == 1 else "Risk of Decline"
#     }
# ---------- PER-TEST AI INSIGHTS ----------

@app.get("/ai/reaction-insight")
def reaction_insight(
    db: Session = Depends(get_db),
    cred: HTTPAuthorizationCredentials = Depends(security)
):

    email = decode_token(cred.credentials)

    user = db.query(User).filter(User.email == email).first()

    if not user:
        return {
            "insight": "User not found — please re-login.",
            "avg_speed": None,
            "stability": None
        }

    tests = (
        db.query(TestResult)
        .filter(
            TestResult.user_id == user.id,
            TestResult.test_type == "reaction",
            TestResult.avg_reaction_ms.isnot(None)
        )
        .order_by(TestResult.created_at.desc())
        .limit(5)
        .all()
    )

    if not tests:
        return {
            "insight": "No reaction tests found yet.",
            "avg_speed": None,
            "stability": None
        }

    vals = [t.avg_reaction_ms for t in tests if t.avg_reaction_ms]

    if not vals:
        return {
            "insight": "No valid reaction data available yet.",
            "avg_speed": None,
            "stability": None
        }

    avg_speed = float(np.mean(vals))
    stability = float(np.std(vals))

    # ---- Better human-friendly interpretation ----
    if avg_speed < 250:
        insight = "Outstanding reaction speed — extremely sharp."
    elif avg_speed < 350:
        insight = "Excellent reaction speed — very sharp and responsive."
    elif avg_speed < 500:
        insight = "Good reaction speed, but consistency can improve."
    elif avg_speed < 650:
        insight = "Moderate reaction speed — practice could help."
    else:
        insight = "Slower reaction times detected — consider rest or more practice."

    return {
        "insight": insight,
        "avg_speed": round(avg_speed, 2),
        "stability": round(stability, 2)
    }
@app.get("/ai/memory-insight")
def memory_insight(
    db: Session = Depends(get_db),
    cred: HTTPAuthorizationCredentials = Depends(security)
):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        return {"insight": "User not found — please re-login."}

    tests = (
        db.query(TestResult)
        .filter(
            TestResult.user_id == user.id,
            TestResult.test_type == "memory",
            TestResult.recall_drop.isnot(None)
        )
        .order_by(TestResult.created_at.desc())
        .limit(5)
        .all()
    )

    if not tests:
        return {"insight": "No memory tests found yet."}

    vals = [t.recall_drop for t in tests if t.recall_drop is not None]

    if not vals:
        return {"insight": "Not enough valid memory data yet."}

    avg_drop = float(np.mean(vals))

    if avg_drop < 0.2:
        insight = "Excellent memory retention with minimal forgetting."
    elif avg_drop < 0.5:
        insight = "Moderate recall — some forgetting observed."
    else:
        insight = "High memory decay — consider spaced repetition practice."

    return {
        "insight": insight,
        "avg_recall_drop": round(avg_drop, 2)
    }
@app.get("/ai/attention-insight")
def attention_insight(
    db: Session = Depends(get_db),
    cred: HTTPAuthorizationCredentials = Depends(security)
):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        return {"insight": "User not found — please re-login."}

    tests = (
        db.query(TestResult)
        .filter(
            TestResult.user_id == user.id,
            TestResult.test_type == "attention",
            TestResult.focus_stability.isnot(None)
        )
        .order_by(TestResult.created_at.desc())
        .limit(5)
        .all()
    )

    if not tests:
        return {"insight": "No attention tests found yet."}

    vals = [t.focus_stability for t in tests if t.focus_stability is not None]

    if not vals:
        return {"insight": "Not enough valid attention data yet."}

    avg_focus = float(np.mean(vals))

    if avg_focus > 0.8:
        insight = "Strong sustained attention — minimal distraction."
    elif avg_focus > 0.6:
        insight = "Good attention with occasional lapses."
    else:
        insight = "Frequent distractions detected — try mindfulness or focus training."

    return {
        "insight": insight,
        "avg_focus_stability": round(avg_focus, 2)
    }
@app.get("/ai/problem-insight")
def problem_insight(
    db: Session = Depends(get_db),
    cred: HTTPAuthorizationCredentials = Depends(security)
):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        return {"insight": "User not found — please re-login."}

    tests = (
        db.query(TestResult)
        .filter(
            TestResult.user_id == user.id,
            TestResult.test_type == "problem",
            TestResult.efficiency_score.isnot(None)
        )
        .order_by(TestResult.created_at.desc())
        .limit(5)
        .all()
    )

    if not tests:
        return {"insight": "No problem-solving tests found yet."}

    vals = [t.efficiency_score for t in tests if t.efficiency_score is not None]

    if not vals:
        return {"insight": "Not enough valid problem-solving data yet."}

    avg_eff = float(np.mean(vals))

    if avg_eff > 0.8:
        insight = "Excellent problem-solving efficiency."
    elif avg_eff > 0.6:
        insight = "Good analytical ability with room for optimization."
    else:
        insight = "Struggling with complex reasoning — practice may help."

    return {
        "insight": insight,
        "avg_efficiency": round(avg_eff, 2)
    }
@app.get("/ai/reasoning-insight")
def reasoning_insight(
    db: Session = Depends(get_db),
    cred: HTTPAuthorizationCredentials = Depends(security)
):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        return {"insight": "User not found — please re-login."}

    tests = (
        db.query(TestResult)
        .filter(
            TestResult.user_id == user.id,
            TestResult.test_type == "reasoning",
            TestResult.logic_consistency.isnot(None)
        )
        .order_by(TestResult.created_at.desc())
        .limit(5)
        .all()
    )

    if not tests:
        return {"insight": "No reasoning tests found yet."}

    vals = [t.logic_consistency for t in tests if t.logic_consistency is not None]

    if not vals:
        return {"insight": "Not enough valid reasoning data yet."}

    avg_logic = float(np.mean(vals))

    if avg_logic > 0.85:
        insight = "Highly consistent logical reasoning."
    elif avg_logic > 0.65:
        insight = "Generally logical, with occasional inconsistency."
    else:
        insight = "Logical inconsistencies detected — consider critical thinking practice."

    return {
        "insight": insight,
        "avg_logic_consistency": round(avg_logic, 2)
    }
from fastapi import Body

@app.post("/start-test")
def start_test(
    test_type: str = Body(..., embed=True),
    db: Session = Depends(get_db),
    cred: HTTPAuthorizationCredentials = Depends(security)
):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid user")

    # 🔥 STEP 1: mark any previous STARTED test as DROPPED
    previous = (
        db.query(TestResult)
        .filter(
            TestResult.user_id == user.id,
            TestResult.test_type == test_type,
            TestResult.status == "started"
        )
        .all()
    )

    for r in previous:
        r.status = "dropped"
        r.completed = 0
    for r in previous:
        r.status = "dropped"
        r.completed = 0
        r.score = None
        r.total = None


    # ✅ STEP 2: create NEW test row
    new_test = TestResult(
        user_id=user.id,
        test_type=test_type,
        status="started",
        completed=0
    )

    db.add(new_test)
    db.commit()

    return {
        "status": "started",
        "result_id": new_test.id
    }
@app.post("/drop-test")
def drop_test(
    test_type: str = Body(..., embed=True),
    db: Session = Depends(get_db),
    cred: HTTPAuthorizationCredentials = Depends(security)
):

    email = decode_token(cred.credentials)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid user")

    # 🔥 find latest started test
    r = (
        db.query(TestResult)
        .filter(
            TestResult.user_id == user.id,
            TestResult.test_type == test_type,
            TestResult.status == "started"
        )
        .order_by(TestResult.created_at.desc())
        .first()
    )

    if not r:
        return {"status": "no active test"}

    r.status = "dropped"
    r.completed = 0
    db.commit()

    return {"status": "dropped"}
# =========================================================
# 🔥 REGENERATIVE TASK GENERATORS (NEW - ADD ONLY)
# =========================================================

import random


MEMORY_POOL = [
    "She finished the report before the meeting started.",
    "He locked the door after leaving the office.",
    "They booked the tickets using their credit card.",
    "The manager approved the budget yesterday.",
    "She saved the file before shutting down.",
    "The cat jumped onto the window sill.",
    "We packed the bags before sunrise.",
    "He answered the phone quickly.",
    "They crossed the bridge carefully.",
    "She watered the plants every morning.",
    "The child opened the colorful umbrella.",
    "They arranged the books on the shelf."
]


@app.get("/task/memory")
def generate_memory_task():
    chosen = random.sample(MEMORY_POOL, 5)

    sentences = []
    for s in chosen:
        last = s.strip(".").split()[-1].lower()

        sentences.append({
            "text": s,
            "last": last
        })

    return {"sentences": sentences}
# =========================================================
# ATTENTION TASK GENERATOR
# =========================================================

SYMBOLS = ["△","○","■","◆","✚"]
TARGETS = ["■","◆"]
SIZE = 6


@app.get("/task/attention")
def generate_attention_task():
    grid = [random.choice(SYMBOLS) for _ in range(SIZE * SIZE)]

    return {
        "grid": grid,
        "targets": TARGETS,
        "size": SIZE
    }
# =========================================================
# LEVEL 3 — RISK GAMBLING DECISION TASK
# =========================================================

import random

@app.get("/task/decision")
def generate_decision_task():
    tasks = []

    for _ in range(6):
        safe = random.randint(200, 500)

        prob = random.choice([30, 40, 50, 60])

        risky_reward = random.randint(700, 1500)

        tasks.append({
            "safe_text": f"Guaranteed ₹{safe}",
            "risky_text": f"{prob}% chance to win ₹{risky_reward}",
            "prob": prob,
            "safe": safe,
            "risky": risky_reward
        })

    random.shuffle(tasks)

    return {"choices": tasks}
@app.get("/task/reasoning")
def generate_reasoning_task():

    questions = []

    for _ in range(6):

        start = random.randint(1, 5)
        step = random.randint(2, 6)

        seq = [start + i*step for i in range(4)]
        answer = start + 4*step

        options = [answer,
                   answer + random.randint(1,5),
                   answer - random.randint(1,5),
                   answer + random.randint(6,10)]

        random.shuffle(options)

        questions.append({
            "sequence": seq,
            "options": options,
            "answer": answer
        })

    return {"questions": questions}
# ===============================
# DEMOGRAPHIC INSIGHTS (NEW)
# ===============================

# ===============================
# DEMOGRAPHIC INSIGHTS (FIXED VERSION)
# ===============================
# ===============================
# DEMOGRAPHIC INSIGHTS (FIXED + WEIGHTED)
# ===============================

@app.get("/demographic-insights")
def demographic_insights(db: Session = Depends(get_db)):

    users = db.query(User).all()

    tests = db.query(TestResult)\
        .filter(
            TestResult.total > 0,
            TestResult.score.isnot(None),
            TestResult.status == "completed"
        ).all()

    # -------------------------
    # SMART COLLECTOR (weighted avg)
    # -------------------------
    def collect(user_ids, test_type):

        group_tests = [
            t for t in tests
            if t.user_id in user_ids and t.test_type == test_type
        ]

        if len(group_tests) < 1:
            return None

        total_score = sum(t.score for t in group_tests)
        total_total = sum(t.total for t in group_tests)

        if total_total == 0:
            return 0

        return round((total_score / total_total) * 100, 2)


    # -------------------------
    # AGE GROUPS
    # -------------------------
    age_groups = {
        "18-22": [],
        "23-30": [],
        "31-40": [],
        "40+": []
    }

    for u in users:
        if not u.age:
            continue

        if 18 <= u.age <= 22:
            age_groups["18-22"].append(u.id)
        elif 23 <= u.age <= 30:
            age_groups["23-30"].append(u.id)
        elif 31 <= u.age <= 40:
            age_groups["31-40"].append(u.id)
        else:
            age_groups["40+"].append(u.id)

    age_result = {}

    for g, ids in age_groups.items():
        age_result[g] = {
            "reaction": collect(ids, "reaction"),
            "memory": collect(ids, "memory"),
            "attention": collect(ids, "attention"),
            "reasoning": collect(ids, "reasoning"),
            "problem": collect(ids, "problem"),
            "decision": collect(ids, "decision"),
            "users": len(ids)
        }


    # -------------------------
    # GENDER GROUPS
    # -------------------------
    gender_groups = {}

    for u in users:
        if not u.gender:
            continue
        gender_groups.setdefault(u.gender, []).append(u.id)

    gender_result = {}

    for g, ids in gender_groups.items():
        gender_result[g] = {
            "reaction": collect(ids, "reaction"),
            "memory": collect(ids, "memory"),
            "attention": collect(ids, "attention"),
            "reasoning": collect(ids, "reasoning"),
            "problem": collect(ids, "problem"),
            "decision": collect(ids, "decision"),
            "users": len(ids)
        }


    # -------------------------
    # EDUCATION GROUPS
    # -------------------------
    education_groups = {}

    for u in users:
        if not u.education_level:
            continue
        education_groups.setdefault(u.education_level, []).append(u.id)

    education_result = {}

    for g, ids in education_groups.items():
        education_result[g] = {
            "reaction": collect(ids, "reaction"),
            "memory": collect(ids, "memory"),
            "attention": collect(ids, "attention"),
            "reasoning": collect(ids, "reasoning"),
            "problem": collect(ids, "problem"),
            "decision": collect(ids, "decision"),
            "users": len(ids)
        }


    # -------------------------
    # RETURN ALL GROUPS
    # -------------------------
    return {
        "age_groups": age_result,
        "gender_groups": gender_result,
        "education_groups": education_result
    }


