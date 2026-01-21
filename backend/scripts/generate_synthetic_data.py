import random
from datetime import datetime, timedelta

from database import SessionLocal
from models import User, TestResult
from auth import hash_password


def create_users(session, n_users=100):
    ages = list(range(18, 81))
    genders = ["male", "female", "other"]
    education = ["High School", "Bachelors", "Masters", "PhD"]

    users = []
    for i in range(n_users):
        email = f"user{i+1}@example.com"
        user = User(
            email=email,
            hashed_password=hash_password("password"),
            age=random.choice(ages),
            gender=random.choice(genders),
            education_level=random.choice(education),
        )
        session.add(user)
        users.append(user)

    session.commit()
    return users


def simulate_test_for_user(session, user_email, start_date, n_events=20):
    # Simulate test attempts across time with possible drift
    results = []
    for i in range(n_events):
        # temporal spacing
        created_at = start_date + timedelta(days=i * random.uniform(0.5, 3.0))
        # choose test type
        test_type = random.choice(["memory", "attention", "reasoning"])
        # base skill varies by user and age
        base_skill = random.normalvariate(0.65, 0.12)
        # slight age effect: older users may have slightly lower base skill
        # (this is synthetic and tunable)
        age_factor = 0
        # duration and noise
        if random.random() < 0.02:
            # occasional lapse (simulate drift/event)
            score_pct = max(0, base_skill - random.uniform(0.2, 0.5))
        else:
            score_pct = min(1.0, max(0.0, base_skill + random.normalvariate(0, 0.08)))

        total = random.choice([3, 4, 5, 6, 10])
        score = int(round(score_pct * total))
        duration_ms = int(random.gauss(30000, 8000))

        tr = TestResult(
            user_email=user_email,
            test_type=test_type,
            score=score,
            total=total,
            duration_ms=duration_ms,
            created_at=created_at,
        )
        session.add(tr)
        results.append(tr)

    session.commit()
    return results


def populate(n_users=200, events_per_user=25):
    session = SessionLocal()
    try:
        users = create_users(session, n_users=n_users)

        # For each user simulate events starting at different times to create longitudinal data
        for idx, user in enumerate(users):
            # staggered start dates across a year
            start_offset_days = random.randint(0, 365)
            start_date = datetime.utcnow() - timedelta(days=365 - start_offset_days)
            simulate_test_for_user(session, user.email, start_date, n_events=events_per_user)

        print(f"Inserted {n_users} users and ~{n_users * events_per_user} test results")
    finally:
        session.close()


if __name__ == "__main__":
    # Default run: populate a moderate-sized synthetic dataset
    populate(n_users=150, events_per_user=30)
