import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from accounts.models import Account

User = get_user_model()

@pytest.fixture
def client():
    return APIClient()

@pytest.fixture
def user(db):
    return User.objects.create_user(
        email="test@example.com",
        username="testuser",
        password="TestPass123!"
    )

@pytest.fixture
def auth_client(client, user):
    response = client.post("/auth/login/", {"email": "test@example.com", "password": "TestPass123!"}, format="json")
    token = response.data["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client

@pytest.fixture
def other_user(db):
    return User.objects.create_user(
        email="other@example.com",
        username="otheruser",
        password="TestPass123!"
    )

@pytest.fixture
def other_auth_client(client, other_user):
    response = client.post("/auth/login/", {"email": "other@example.com", "password": "TestPass123!"}, format="json")
    token = response.data["access"]
    c = APIClient()
    c.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return c


@pytest.mark.django_db
def test_create_account(auth_client):
    response = auth_client.post("/api/accounts/", {
        "name": "Main Checking",
        "account_type": "checking",
        "balance": "1000.00"
    }, format="json")
    assert response.status_code == 201
    assert response.data["name"] == "Main Checking"
    assert response.data["balance"] == "1000.00"


@pytest.mark.django_db
def test_list_accounts_scoped_to_user(auth_client, other_auth_client, user, other_user):
    Account.objects.create(user=user, name="My Account", account_type="checking", balance=500)
    Account.objects.create(user=other_user, name="Their Account", account_type="savings", balance=200)

    response = auth_client.get("/api/accounts/")
    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["name"] == "My Account"


@pytest.mark.django_db
def test_create_account_requires_auth(client):
    response = client.post("/api/accounts/", {
        "name": "No Auth",
        "account_type": "checking",
        "balance": "0"
    }, format="json")
    assert response.status_code == 401