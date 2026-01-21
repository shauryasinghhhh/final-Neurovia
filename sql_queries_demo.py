import sqlite3

conn = sqlite3.connect('neurovia.db')
cursor = conn.cursor()

print('=' * 70)
print('SQL QUERY EXAMPLES - INSERT, UPDATE, DELETE, COUNT, AVG')
print('=' * 70)

# ============ COUNT QUERIES ============
print('\n--- COUNT QUERIES ---\n')

print('1. Total users:')
cursor.execute('SELECT COUNT(*) FROM users')
print(f"   SELECT COUNT(*) FROM users;")
print(f"   Result: {cursor.fetchone()[0]} users\n")

print('2. Total test results:')
cursor.execute('SELECT COUNT(*) FROM test_results')
print(f"   SELECT COUNT(*) FROM test_results;")
print(f"   Result: {cursor.fetchone()[0]} test results\n")

print('3. Users by gender:')
cursor.execute('SELECT gender, COUNT(*) FROM users WHERE gender IS NOT NULL GROUP BY gender')
print(f"   SELECT gender, COUNT(*) FROM users WHERE gender IS NOT NULL GROUP BY gender;")
for row in cursor.fetchall():
    print(f"   - {row[0]}: {row[1]}")

print('\n4. Users by education level:')
cursor.execute('SELECT education_level, COUNT(*) FROM users WHERE education_level IS NOT NULL GROUP BY education_level')
print(f"   SELECT education_level, COUNT(*) FROM users WHERE education_level IS NOT NULL GROUP BY education_level;")
for row in cursor.fetchall():
    print(f"   - {row[0]}: {row[1]}")

# ============ AVG QUERIES ============
print('\n--- AVG (AVERAGE) QUERIES ---\n')

print('5. Average test score by test type:')
cursor.execute('SELECT test_type, ROUND(AVG(CAST(score AS FLOAT) / total * 100), 2) as avg_percentage FROM test_results GROUP BY test_type')
print(f"   SELECT test_type, AVG(score/total*100) FROM test_results GROUP BY test_type;")
for row in cursor.fetchall():
    print(f"   - {row[0]}: {row[1]}%")

print('\n6. Average test score by education level:')
cursor.execute('''
    SELECT u.education_level, ROUND(AVG(CAST(t.score AS FLOAT) / t.total * 100), 2) as avg_percentage 
    FROM test_results t 
    JOIN users u ON t.user_email = u.email 
    WHERE u.education_level IS NOT NULL 
    GROUP BY u.education_level
''')
print(f"   SELECT u.education_level, AVG(score/total*100)")
print(f"   FROM test_results t JOIN users u ON t.user_email = u.email")
print(f"   GROUP BY u.education_level;")
for row in cursor.fetchall():
    print(f"   - {row[0]}: {row[1]}%")

print('\n7. Average test score by age:')
cursor.execute('''
    SELECT u.age, ROUND(AVG(CAST(t.score AS FLOAT) / t.total * 100), 2) as avg_percentage 
    FROM test_results t 
    JOIN users u ON t.user_email = u.email 
    WHERE u.age IS NOT NULL 
    GROUP BY u.age 
    ORDER BY u.age
    LIMIT 10
''')
print(f"   SELECT u.age, AVG(score/total*100) FROM test_results t")
print(f"   JOIN users u ON t.user_email = u.email")
print(f"   GROUP BY u.age ORDER BY u.age (showing first 10):")
for row in cursor.fetchall():
    print(f"   - Age {row[0]}: {row[1]}%")

# ============ INSERT EXAMPLES ============
print('\n--- INSERT EXAMPLES (DEMONSTRATION ONLY) ---\n')

print('8. Example INSERT for new user:')
print("""
    INSERT INTO users (email, hashed_password, age, gender, education_level)
    VALUES ('newuser@example.com', 'hashed_pw_here', 35, 'male', 'Bachelors');
""")

print('9. Example INSERT for test result:')
print("""
    INSERT INTO test_results (user_email, test_type, score, total, duration_ms)
    VALUES ('newuser@example.com', 'memory', 8, 10, 5000);
""")

# ============ UPDATE EXAMPLES ============
print('\n--- UPDATE EXAMPLES (DEMONSTRATION ONLY) ---\n')

print('10. Example UPDATE user age:')
print("""
    UPDATE users SET age = 40 WHERE email = 'user@example.com';
""")

print('11. Example UPDATE test result:')
print("""
    UPDATE test_results SET score = 9, duration_ms = 4500 
    WHERE id = 1;
""")

# ============ DELETE EXAMPLES ============
print('\n--- DELETE EXAMPLES (DEMONSTRATION ONLY) ---\n')

print('12. Example DELETE test result:')
print("""
    DELETE FROM test_results WHERE id = 1;
""")

print('13. Example DELETE all results for a user:')
print("""
    DELETE FROM test_results WHERE user_email = 'user@example.com';
""")

# ============ ACTUAL MODIFICATION DEMO ============
print('\n--- LIVE MODIFICATION EXAMPLE ---\n')

# Insert a test user (will be rolled back)
test_email = 'testuser_demo@example.com'
print(f'14. Inserting test user: {test_email}')
print(f"    INSERT INTO users (email, hashed_password, age, gender, education_level)")
print(f"    VALUES ('{test_email}', 'demo_hash', 25, 'male', 'Bachelors');")

try:
    cursor.execute('INSERT INTO users (email, hashed_password, age, gender, education_level) VALUES (?, ?, ?, ?, ?)',
                   (test_email, 'demo_hash_pwd', 25, 'male', 'Bachelors'))
    conn.commit()
    
    cursor.execute('SELECT COUNT(*) FROM users WHERE email = ?', (test_email,))
    count = cursor.fetchone()[0]
    print(f"    ✓ Inserted! Current count: {count}")
    
    # Show the inserted row
    cursor.execute('SELECT id, email, age, gender, education_level FROM users WHERE email = ?', (test_email,))
    row = cursor.fetchone()
    print(f"    Row: ID={row[0]}, Email={row[1]}, Age={row[2]}, Gender={row[3]}, Education={row[4]}")
    
    # Now delete it
    print(f'\n    Deleting test user...')
    cursor.execute('DELETE FROM users WHERE email = ?', (test_email,))
    conn.commit()
    print(f"    ✓ Deleted!")
    
except Exception as e:
    print(f"    ✗ Error: {e}")

conn.close()

print('\n' + '=' * 70)
print('Note: Above INSERT/UPDATE/DELETE examples show syntax.')
print('The live example demonstrated insert + delete on a test user.')
print('=' * 70)
