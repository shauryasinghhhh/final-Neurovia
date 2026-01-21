import sqlite3

conn = sqlite3.connect('neurovia.db')
cursor = conn.cursor()

print('========== USERS TABLE ==========')
cursor.execute('SELECT id, email, age, gender, education_level FROM users LIMIT 10')
rows = cursor.fetchall()
if rows:
    print('ID | Email | Age | Gender | Education')
    for row in rows:
        print(f'{row[0]} | {row[1]} | {row[2]} | {row[3]} | {row[4]}')
    cursor.execute('SELECT COUNT(*) FROM users')
    print(f'\nTotal users: {cursor.fetchone()[0]}')
else:
    print('No users found')

print('\n========== TEST RESULTS TABLE ==========')
cursor.execute('SELECT id, user_email, test_type, score, total FROM test_results LIMIT 10')
rows = cursor.fetchall()
if rows:
    print('ID | Email | Test Type | Score | Total')
    for row in rows:
        print(f'{row[0]} | {row[1]} | {row[2]} | {row[3]} | {row[4]}')
    cursor.execute('SELECT COUNT(*) FROM test_results')
    print(f'\nTotal test results: {cursor.fetchone()[0]}')
else:
    print('No test results found')

conn.close()
