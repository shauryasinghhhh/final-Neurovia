from models import TestResult

def get_reaction_trend(db, limit=10):
    results = db.query(TestResult)\
                .filter(TestResult.test_type == "reaction")\
                .order_by(TestResult.created_at.desc())\
                .limit(limit).all()
    return [
    r.avg_reaction_ms if r.avg_reaction_ms is not None else r.duration_ms
    for r in results
    if (r.avg_reaction_ms is not None or r.duration_ms is not None)
]


def get_reaction_drift(db, limit=5):
    results = db.query(TestResult)\
                .filter(TestResult.test_type == "reaction")\
                .order_by(TestResult.created_at.desc())\
                .limit(limit).all()
    return [
    r.avg_reaction_ms if r.avg_reaction_ms is not None else r.duration_ms
    for r in results
    if (r.avg_reaction_ms is not None or r.duration_ms is not None)
][::-1]
