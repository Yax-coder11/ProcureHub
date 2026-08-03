import os
import json
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
import django
django.setup()

from rest_framework.test import APIClient
from django.contrib.auth import get_user_model

User = get_user_model()

print("==================================================================")
print("TESTING PUBLIC REGISTRATION RESTRICTION & ADMIN CREATION GATES")
print("==================================================================")

client = APIClient()

# 1. Attempt Public Registration with role="admin" -> Must fail with 400
res_admin_signup = client.post('/api/auth/register/', data={
    'username': 'attempted_admin_hacker',
    'email': 'hacker@example.com',
    'password': 'Password123!',
    'password_confirm': 'Password123!',
    'first_name': 'Hacker',
    'last_name': 'Admin',
    'role': 'admin'
}, format='json')

print("1. Public Admin Registration Status:", res_admin_signup.status_code)
assert res_admin_signup.status_code == 400, "Public registration with role='admin' must return 400"
assert 'role' in res_admin_signup.data or 'detail' in res_admin_signup.data
print("[OK] Requirement 3 Validated: Public registration with role='admin' blocked with 400.")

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
    print(f"[OK] Requirement 1 Validated: Public registration for role '{r}' created username '{res_valid.data['username']}'.")

# 3. Verify Existing Admin Account Login & Functionality
admin_user = User.objects.filter(role='admin').first()
if not admin_user:
    admin_user = User.objects.create_user(username='admin_boss_test', password='Password123!', role='admin')
else:
    admin_user.set_password('Password123!')
    admin_user.save()

res_login = client.post('/api/auth/login/', data={
    'username': admin_user.username,
    'password': 'Password123!'
}, format='json')

assert res_login.status_code == 200
print("[OK] Requirement 4 Validated: Existing Admin account logged in successfully.")

# 4. Privileged Admin User Creation via /api/auth/admin/users/ by Admin user
User.objects.filter(username='new_created_admin_by_boss').delete()
client.force_authenticate(user=admin_user)
res_priv_admin = client.post('/api/auth/admin/users/', data={
    'username': 'new_created_admin_by_boss',
    'email': 'new_boss@example.com',
    'password': 'Password123!',
    'first_name': 'NewBoss',
    'last_name': 'Admin',
    'role': 'admin'
}, format='json')

assert res_priv_admin.status_code == 201, f"Expected 201 for privileged Admin creation, got {res_priv_admin.status_code}"
created_admin_user = User.objects.get(username='new_created_admin_by_boss')
assert created_admin_user.role == 'admin'
print("[OK] Requirement 5 Validated: Admin account created successfully by existing Admin through User Management.")

# 5. Verify Non-Admin Users CANNOT access /api/auth/admin/users/
User.objects.filter(username='unauthorized_admin_create').delete()
vendor_user, _ = User.objects.get_or_create(username='non_admin_test_vendor', defaults={'role': 'vendor', 'is_superuser': False, 'is_staff': False})
vendor_user.role = 'vendor'
vendor_user.is_superuser = False
vendor_user.is_staff = False
vendor_user.save()

client.force_authenticate(user=vendor_user)
res_forbidden = client.post('/api/auth/admin/users/', data={
    'username': 'unauthorized_admin_create',
    'email': 'unauth@example.com',
    'password': 'Password123!',
    'role': 'admin'
}, format='json')

assert res_forbidden.status_code == 403
print("[OK] Privilege Protection Validated: Non-admin user blocked with 403 Forbidden.")

print("==================================================================")
print("ALL REGISTRATION RESTRICTION TESTS PASSED 100%!")
print("==================================================================")
