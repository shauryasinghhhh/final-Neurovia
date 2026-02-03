import sqlite3
import numpy as np
import os

DB = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "neurovia.db"))


def analyze_user(user_id: int):
    con = sqlite3.connect(DB)
    cur = con.cursor()

    cur.execute("""
        SELECT test_type, score 
        FROM test_results 
        WHERE user_id = ?
        ORDER BY created_at
    """, (user_id,))
    rows = cur.fetchall()
    con.close()

    data = {}
    for t, s in rows:
        data.setdefault(t, []).append(s)

    insights = {}

    for test, scores in data.items():
        arr = np.array(scores, dtype=float)

        # --------- NEW: ANOMALY DETECTION (SAFE ADDITION) ---------
        is_anomaly = False
        if len(arr) >= 5:
            mean_val = np.mean(arr)
            std_val = np.std(arr) + 1e-6   # avoid divide-by-zero
            z_score = (arr[-1] - mean_val) / std_val
            if abs(z_score) > 1.5:  # more than 2 std deviations away
                is_anomaly = True
        # ----------------------------------------------------------

        if len(arr) < 3:
            drift = "Not enough data"
            trend = "Not enough data"
            change_pct = 0
        else:
            baseline = np.mean(arr[:3]) if len(arr) >= 3 else arr[0]
            recent = np.mean(arr[-3:]) if len(arr) >= 3 else arr[-1]

            diff = recent - baseline
            change_pct = round((diff / max(baseline, 1)) * 100, 2)

            volatility = np.std(arr)

            if change_pct > 10:
                trend = "Improving"
            elif change_pct < -10:
                trend = "Declining"
            else:
                trend = "Stable"

            if volatility > 20:
                drift = "High Cognitive Drift"
            elif volatility > 10:
                drift = "Moderate Drift"
            else:
                drift = "Stable"

        insights[test] = {
            "attempts": len(arr),
            "average": round(float(arr.mean()), 2),
            "trend": trend,
            "change_pct": change_pct,
            "drift": drift,
            "volatility": round(float(np.std(arr)), 2),
            "is_anomaly": is_anomaly   # NEW FIELD
        }

    return insights
