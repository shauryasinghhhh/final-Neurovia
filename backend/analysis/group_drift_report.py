"""
Compute time-trend slopes of `score_pct` per demographic group and list top groups
showing the largest positive and negative trends (candidate drift groups).

Run with PYTHONPATH=backend: 
  $env:PYTHONPATH='backend'; python backend/analysis/group_drift_report.py
"""
from pathlib import Path
from datetime import datetime

from database import SessionLocal
from models import User, TestResult

import pandas as pd
import numpy as np
from scipy import stats

OUT_DIR = Path(__file__).parent / 'outputs'
OUT_DIR.mkdir(parents=True, exist_ok=True)


def load_df():
    session = SessionLocal()
    try:
        users = session.query(User).all()
        results = session.query(TestResult).all()
        users_df = pd.DataFrame([{'email':u.email,'age':u.age,'gender':u.gender,'education_level':u.education_level} for u in users])
        res_df = pd.DataFrame([{'user_email':r.user_email,'test_type':r.test_type,'score':r.score,'total':r.total,'duration_ms':r.duration_ms,'created_at':r.created_at} for r in results])
        df = res_df.merge(users_df, left_on='user_email', right_on='email', how='left')
        df['created_at'] = pd.to_datetime(df['created_at'])
        df['score_pct'] = df['score']/df['total'].replace(0,np.nan)
        df = df.dropna(subset=['score_pct'])
        return df
    finally:
        session.close()


def compute_group_slopes(df, group_cols, min_obs=30):
    # convert date to ordinal days
    df = df.copy()
    df['day'] = (df['created_at'] - df['created_at'].min()).dt.total_seconds() / 86400.0

    rows = []
    grouped = df.groupby(group_cols + ['test_type'])
    for name, g in grouped:
        if len(g) < min_obs:
            continue
        x = g['day'].values
        y = g['score_pct'].values
        slope, intercept, rvalue, pval, stderr = stats.linregress(x, y)
        entry = dict(zip(group_cols + ['test_type'], name if isinstance(name, tuple) else (name,)))
        entry.update({'n': len(g), 'slope_per_day': float(slope), 'slope_per_year': float(slope*365), 'r': float(rvalue), 'p': float(pval)})
        rows.append(entry)

    return pd.DataFrame(rows)


def main():
    df = load_df()
    print('total records:', len(df))

    # compute slopes by age_bin, gender, education
    df['age_bin'] = pd.cut(df['age'].fillna(df['age'].median()), bins=[17,30,45,60,100], labels=['18-30','31-45','46-60','60+'])

    # 1) by age_bin
    slopes_age = compute_group_slopes(df, ['age_bin'])
    slopes_age.to_csv(OUT_DIR / 'group_slopes_agebin.csv', index=False)

    # 2) by gender
    slopes_gender = compute_group_slopes(df, ['gender'])
    slopes_gender.to_csv(OUT_DIR / 'group_slopes_gender.csv', index=False)

    # 3) by education_level
    slopes_edu = compute_group_slopes(df, ['education_level'])
    slopes_edu.to_csv(OUT_DIR / 'group_slopes_education.csv', index=False)

    # report top positive and negative slopes across all groups
    all_slopes = pd.concat([slopes_age, slopes_gender, slopes_edu], ignore_index=True)
    all_slopes = all_slopes.sort_values('slope_per_year')

    print('\nTop 5 largest negative trends (score_pct per year):')
    print(all_slopes.head(5)[['test_type'] + [c for c in all_slopes.columns if c not in ['test_type','n','r','p','slope_per_day','slope_per_year']]+['slope_per_year','n','p']].to_string(index=False))

    print('\nTop 5 largest positive trends (score_pct per year):')
    print(all_slopes.tail(5)[['test_type'] + [c for c in all_slopes.columns if c not in ['test_type','n','r','p','slope_per_day','slope_per_year']]+['slope_per_year','n','p']].to_string(index=False))

    print('\nCSV outputs written to', OUT_DIR)


if __name__ == '__main__':
    main()
# import sqlite3
# import pandas as pd
# import numpy as np

# def cognitive_health_score():
#     con = sqlite3.connect("neurovia.db")

#     rt = pd.read_sql("""
#         SELECT reaction_time FROM test_logs
#         WHERE test_type='reaction_multi_color' AND completed=1
#     """, con)

#     att = pd.read_sql("""
#         SELECT score FROM results WHERE test_type='attention'
#     """, con)

#     comp = pd.read_sql("""
#         SELECT completed FROM test_logs
#     """, con)

#     if len(rt)<5 or len(att)<5:
#         return {"status": "Not enough data"}

#     rt_score = max(0, 100 - (rt.reaction_time.mean() - 300) / 2)
#     att_score = min(100, att.score.mean()/5)
#     completion_rate = (comp.completed.sum()/len(comp))*100

#     consistency = 100 - (rt.reaction_time.std()/10)

#     final = round(
#         0.4*rt_score +
#         0.3*att_score +
#         0.2*completion_rate +
#         0.1*consistency , 2)

#     return {
#         "final_score": final,
#         "reaction_component": round(rt_score,2),
#         "attention_component": round(att_score,2),
#         "completion_component": round(completion_rate,2),
#         "consistency_component": round(consistency,2)
#     }
