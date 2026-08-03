import os
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
import django
django.setup()
from apps.authentication.serializers import LoginSerializer

# Test login using EMAIL instead of username
s = LoginSerializer(data={'username': 'vendor1@example.com', 'password': 'Abc12345'})
print('Email Login Valid:', s.is_valid())
if not s.is_valid():
    print(s.errors)
else:
    print('Logged in user:', s.validated_data['user']['username'], 'with role:', s.validated_data['user']['role'])
