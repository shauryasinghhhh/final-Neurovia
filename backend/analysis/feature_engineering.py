from statistics import mean, stdev
import numpy as np

# ---------- FEATURE ENGINEERING (CORE AI LOGIC) ----------

def reaction_features(tests):
    """Build features for reaction AI"""
    rts = [t.avg_reaction_ms for t in tests if t.avg_reaction_ms]

    if len(rts) < 2:
        return None

    trend = rts[-1] - rts[0]          # slope (improving or declining)
    stability = float(np.std(rts))   # consistency
    avg_speed = float(mean(rts))

    return {
        "trend": trend,
        "stability": stability,
        "avg_speed": avg_speed
    }


def decision_features(tests):
    """Build features for decision AI"""
    scores = [t.score for t in tests]

    if not scores:
        return None

    impulsivity = [t.impulsivity_index for t in tests if t.impulsivity_index]
    risk = [t.risk_bias for t in tests if t.risk_bias]

    return {
        "avg_impulsivity": float(mean(impulsivity)) if impulsivity else 0.0,
        "avg_risk_bias": float(mean(risk)) if risk else 0.0,
        "recent_score": scores[-1]
    }


def overall_features(tests):
    """Features for overall cognitive health AI"""
    if not tests:
        return None

    ratios = [t.score / t.total for t in tests if t.total and t.total > 0]

    if not ratios:
        return None

    return [
        float(mean(ratios)),           # average performance
        float(np.std(ratios)),        # stability
        len(tests) / 10.0             # completion rate
    ]
