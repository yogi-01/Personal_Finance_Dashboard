import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")
os.environ.setdefault("DATABASE_URL", "postgresql://finance_user:finance_pass@localhost:5434/finance_test")
os.environ.setdefault("GROQ_API_KEY", "test-key")

django.setup()