import numpy as np
import sqlite3
import os

from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

# ---- Point to your real DB ----
DB = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "neurovia.db"))

# ---- GLOBAL MODEL (safe to build at import) ----
model = Pipeline([
    ("scaler", StandardScaler()),
    ("clf", LogisticRegression())
])

_MODEL_READY = False


def load_training_data():
    """Build training data from real user test results."""
    if not os.path.exists(DB):
        return None, None

    con = sqlite3.connect(DB)
    cur = con.cursor()

    # Guard: table may not exist yet
    cur.execute("""
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='test_results'
    """)
    if not cur.fetchone():
        con.close()
        return None, None

    cur.execute("""
        SELECT user_id, score, total, created_at
        FROM test_results
        WHERE total > 0
        ORDER BY user_id, created_at DESC
    """)

    rows = cur.fetchall()
    con.close()

    user_data = {}
    for user_id, score, total, created_at in rows:
        user_data.setdefault(user_id, []).append(score / total)

    X, y = [], []

    for ratios in user_data.values():
        if len(ratios) < 5:
            continue

        ratios = ratios[:10]

        trend = (ratios[0] - ratios[-1]) * 100
        stability = float(np.std(ratios)) * 100
        completion_rate = len(ratios) / 10.0

        label = 1 if ratios[0] >= np.mean(ratios) else 0

        X.append([trend, stability, completion_rate])
        y.append(label)

    if len(X) < 5:
        return None, None

    return np.array(X), np.array(y)


def _ensure_model():
    """Train model only when needed."""
    global _MODEL_READY

    if _MODEL_READY:
        return

    X, y = load_training_data()

    # ---- Fallback training ----
    if X is None or len(X) < 5:
        X = np.array([
            [-60, 120, 0.2],
            [-30, 100, 0.3],
            [-10,  80, 0.4],
            [ 10,  60, 0.6],
            [ 30,  40, 0.8],
            [ 70,  25, 0.95],
        ])
        y = np.array([0, 0, 0, 1, 1, 1])

    model.fit(X, y)
    _MODEL_READY = True


def safe_predict(features):
    """
    features = [trend, stability, completion_rate]
    returns: (prediction, confidence)
    """
    try:
        _ensure_model()

        features = np.array(features, dtype=np.float64)

        if np.any(np.isnan(features)) or np.any(np.isinf(features)):
            return 0, 0.0

        prob = model.predict_proba([features])[0][1]
        pred = int(prob > 0.5)

        return pred, float(prob)

    except Exception:
        # NEVER crash API because of AI
        return 0, 0.0
