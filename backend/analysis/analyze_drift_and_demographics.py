"""
Analysis script: Detect cognitive drift over time and quantify demographic effects.

Usage (run from repo root):
  python backend/analysis/analyze_drift_and_demographics.py

This script expects the project's SQLAlchemy models and DB to be accessible.
It attempts to import pandas, numpy, matplotlib, scipy and scikit-learn and
prints an instruction if they are missing.

Outputs:
  - prints summary tables
  - saves simple plots to `backend/analysis/outputs/`

Approach:
  1. Load `User` and `TestResult` tables into pandas DataFrames.
  2. Compute normalized score `score_pct = score / total` and parse timestamps.
  3. For drift detection: split the timeline into windows (e.g., first vs last quarter)
     and run Kolmogorov-Smirnov and t-tests to check for distributional shifts.
  4. For demographic effects: aggregate by age bins, gender, and education level,
     compute group means/CI and fit a simple linear model to estimate effect sizes.
"""

import os
from pathlib import Path
from datetime import datetime

from database import SessionLocal
from models import User, TestResult

try:
    import pandas as pd
    import numpy as np
    import matplotlib.pyplot as plt
    import seaborn as sns
    from scipy import stats
    from sklearn.linear_model import LinearRegression
except Exception as e:
    print("Missing analysis dependencies:", e)
    print("Install with: pip install pandas numpy matplotlib seaborn scipy scikit-learn")
    raise


OUT_DIR = Path(__file__).parent / "outputs"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def load_data():
    session = SessionLocal()
    try:
        users = session.query(User).all()
        results = session.query(TestResult).all()

        users_df = pd.DataFrame([{
            "email": u.email,
            "age": u.age,
            "gender": u.gender,
            "education_level": u.education_level,
        } for u in users])

        results_df = pd.DataFrame([{
            "user_email": r.user_email,
            "test_type": r.test_type,
            "score": r.score,
            "total": r.total,
            "duration_ms": r.duration_ms,
            "created_at": r.created_at,
        } for r in results])

        # merge
        df = results_df.merge(users_df, left_on="user_email", right_on="email", how="left")

        # preprocess
        df["created_at"] = pd.to_datetime(df["created_at"])
        df["score_pct"] = df["score"] / df["total"].replace(0, np.nan)
        df = df.dropna(subset=["score_pct"])

        return df
    finally:
        session.close()


def detect_drift(df, test_type="memory"):
    sub = df[df["test_type"] == test_type].sort_values("created_at")
    if sub.empty:
        print(f"No data for {test_type}")
        return None

    # split timeline into quartiles for a simple distributional test (keeps backwards compat)
    n = len(sub)
    q1 = sub.iloc[: n // 4]
    q4 = sub.iloc[- (n // 4) :]

    # compare distributions
    stat_ks, p_ks = stats.ks_2samp(q1["score_pct"], q4["score_pct"] )
    stat_t, p_t = stats.ttest_ind(q1["score_pct"], q4["score_pct"], equal_var=False)

    summary = {
        "test_type": test_type,
        "n_total": n,
        "n_q1": len(q1),
        "n_q4": len(q4),
        "ks_stat": float(stat_ks),
        "ks_pvalue": float(p_ks),
        "t_stat": float(stat_t),
        "t_pvalue": float(p_t),
        "mean_q1": float(q1["score_pct"].mean()),
        "mean_q4": float(q4["score_pct"].mean()),
    }

    # --- time-aggregated series and rolling mean ---
    ts = sub.set_index('created_at').resample('7D').agg({'score_pct': 'mean'}).dropna()
    if len(ts) > 3:
        ts['rolling_mean'] = ts['score_pct'].rolling(window=4, min_periods=1).mean()
        ts['rolling_std'] = ts['score_pct'].rolling(window=4, min_periods=1).std().fillna(0)

        # simple CUSUM implementation on the weekly mean series
        mu = ts['score_pct'].mean()
        s = ts['score_pct'] - mu
        cusum = s.cumsum()
        ts['cusum'] = cusum

        # detect small set of candidate drift points where absolute cumsum is large
        threshold = max(3 * ts['score_pct'].std(), 0.05)
        drift_points = ts[ts['cusum'].abs() > threshold].index.tolist()
    else:
        ts['rolling_mean'] = ts['score_pct']
        ts['cusum'] = 0
        drift_points = []

    # plot time series with rolling mean and CUSUM annotation
    plt.figure(figsize=(10, 4))
    plt.plot(ts.index, ts['score_pct'], marker='o', linestyle='-', label='weekly_mean')
    plt.plot(ts.index, ts['rolling_mean'], color='red', label='rolling_mean')
    for dp in drift_points:
        plt.axvline(dp, color='orange', linestyle='--', alpha=0.7)
    plt.title(f"Time series (weekly mean) and rolling mean — {test_type}")
    plt.ylabel('score_pct')
    plt.legend()
    plt.tight_layout()
    plt.savefig(OUT_DIR / f"time_series_{test_type}.png")
    plt.close()

    # also save cusum plot
    if 'cusum' in ts:
        plt.figure(figsize=(10, 3))
        plt.plot(ts.index, ts['cusum'], label='cusum')
        for dp in drift_points:
            plt.axvline(dp, color='orange', linestyle='--', alpha=0.7)
        plt.title(f"CUSUM (weekly mean) — {test_type}")
        plt.tight_layout()
        plt.savefig(OUT_DIR / f"cusum_{test_type}.png")
        plt.close()

    # keep previous KDE comparison plot for reference
    plt.figure(figsize=(8, 4))
    sns.kdeplot(q1["score_pct"], label="early", fill=True)
    sns.kdeplot(q4["score_pct"], label="late", fill=True)
    plt.title(f"Score distribution early vs late — {test_type}")
    plt.xlabel("score_pct")
    plt.legend()
    plt.tight_layout()
    plt.savefig(OUT_DIR / f"drift_{test_type}.png")
    plt.close()

    # attach detected drift points to summary
    summary['drift_points'] = [d.isoformat() for d in drift_points]

    return summary


def demographic_effects(df):
    df2 = df.copy()
    # age bins
    df2["age_bin"] = pd.cut(df2["age"].fillna(df2["age"].median()), bins=[17, 30, 45, 60, 100], labels=["18-30", "31-45", "46-60", "60+"])

    agg = df2.groupby(["test_type", "age_bin", "gender", "education_level"])['score_pct'].agg(['count', 'mean', 'std']).reset_index()
    agg.to_csv(OUT_DIR / "demographic_aggregation.csv", index=False)

    # simple linear model to estimate effect of age on score_pct (per test_type)
    models = {}
    for t in df2['test_type'].unique():
        sub = df2[df2['test_type'] == t].dropna(subset=['age'])
        if len(sub) < 20:
            continue
        X = sub[['age']].values
        y = sub['score_pct'].values
        lr = LinearRegression().fit(X, y)
        coef = lr.coef_[0]
        intercept = lr.intercept_
        models[t] = {'coef_age': float(coef), 'intercept': float(intercept), 'n': len(sub)}

    # plot mean score by age bin for each test
    g = sns.catplot(data=df2, x='age_bin', y='score_pct', col='test_type', kind='box', col_wrap=3, height=4)
    plt.tight_layout()
    plt.savefig(OUT_DIR / 'score_by_agebin.png')
    plt.close()

    # line plots with CI over time by demographic groups (example: gender)
    try:
        df2['week'] = df2['created_at'].dt.to_period('W').apply(lambda r: r.start_time)
        for t in df2['test_type'].unique():
            sub = df2[df2['test_type'] == t]
            plt.figure(figsize=(10, 5))
            sns.lineplot(data=sub, x='week', y='score_pct', hue='gender', ci='sd')
            plt.title(f"Weekly mean score by gender — {t}")
            plt.xticks(rotation=30)
            plt.tight_layout()
            plt.savefig(OUT_DIR / f'weekly_by_gender_{t}.png')
            plt.close()
    except Exception:
        # if time-based grouping fails, ignore and continue
        pass

    return models, agg


def main():
    df = load_data()
    print("Records loaded:", len(df))

    # Drift detection per test type
    drift_reports = []
    for t in df['test_type'].unique():
        r = detect_drift(df, test_type=t)
        if r:
            drift_reports.append(r)

    drift_df = pd.DataFrame(drift_reports)
    drift_df.to_csv(OUT_DIR / 'drift_summary.csv', index=False)
    print("Drift summary saved to", OUT_DIR / 'drift_summary.csv')

    models, agg = demographic_effects(df)
    print("Linear models (age effect):")
    for k, v in models.items():
        print(k, v)

    print("Aggregations saved to", OUT_DIR / 'demographic_aggregation.csv')


if __name__ == '__main__':
    main()
import sqlite3
import pandas as pd

def reaction_time_drift():
    con = sqlite3.connect("neurovia.db")
    df = pd.read_sql("""
        SELECT reaction_time, created_at
        FROM test_logs
        WHERE test_type = 'reaction_multi_color'
        AND completed = 1
    """, con)

    if len(df) < 10:
        return {"status": "Not enough data"}

    df["created_at"] = pd.to_datetime(df["created_at"])
    df["week"] = df["created_at"].dt.isocalendar().week

    weekly = df.groupby("week")["reaction_time"].mean().reset_index()

    drift = False
    if len(weekly) >= 2 and weekly.iloc[-1]["reaction_time"] > weekly.iloc[-2]["reaction_time"] * 1.1:
        drift = True

    return {
        "weekly_average": weekly.tail(4).to_dict("records"),
        "drift_detected": drift
    }
