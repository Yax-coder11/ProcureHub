import os
import json
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
import django
django.setup()

from rest_framework.test import APIClient
from django.contrib.auth import get_user_model

User = get_user_model()

print("==================================================================")
print("TESTING PUBLIC REGISTRATION RESTRICTION")
print("==================================================================")

client = APIClient()

# 1. Attempt Public Registration with non-existent / invalid role -> Must fail with 400
res_invalid_signup = client.post('/api/auth/register/', data={
    'username': 'attempted_invalid_role_user',
    'email': 'invalid_role@example.com',
    'password': 'Password123!',
    'password_confirm': 'Password123!',
    'first_name': 'Invalid',
    'last_name': 'Role',
    'role': 'admin'
}, format='json')

print("1. Invalid Role Registration Status:", res_invalid_signup.status_code)
assert res_invalid_signup.status_code == 400, "Registration with role='admin' must return 400"
assert 'role' in res_invalid_signup.data or 'detail' in res_invalid_signup.data
print("[OK] Validated: Registration with role='admin' blocked with 400.")

# 2. Public Registration with valid roles (vendor, manager, procurement_officer) -> Must succeed with 201
valid_roles = ['vendor', 'manager', 'procurement_officer']
for r in valid_roles:
    username = f'user_reg_{r}'
    User.objects.filter(username=username).delete()
    res_valid = client.post('/api/auth/register/', data={
        'username': username,
        'email': f'{r}_reg@example.com',
        'password': 'Password123!',
        'password_confirm': 'Password123!',
        'first_name': 'Valid',
        'last_name': r.capitalize(),
        'role': r
    }, format='json')
    assert res_valid.status_code == 201, f"Expected 201 for role {r}, got {res_valid.status_code}: {res_valid.data}"
    print(f"[OK] Validated: Public registration for role '{r}' created username '{res_valid.data['username']}'.")

# 3. Verify Login for valid roles
for r in valid_roles:
    username = f'user_reg_{r}'
    res_login = client.post('/api/auth/login/', data={
        'username': username,
        'password': 'Password123!'
    }, format='json')
    assert res_login.status_code == 200, f"Login failed for role {r}"
    assert res_login.data['user']['role'] == r
    print(f"[OK] Validated: Account for '{r}' logged in successfully.")

print("==================================================================")
print("ALL REGISTRATION RESTRICTION TESTS PASSED 100%!")
print("==================================================================")
