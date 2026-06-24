import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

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


@pytest.mark.django_db
def test_register_success(client):
    response = client.post("/auth/register/", {
        "email": "new@example.com",
        "username": "newuser",
        "password": "TestPass123!"
    }, format="json")
    assert response.status_code == 201
    assert response.data["email"] == "new@example.com"
    assert "password" not in response.data


@pytest.mark.django_db
def test_register_duplicate_email_fails(client, user):
    response = client.post("/auth/register/", {
        "email": "test@example.com",
        "username": "another",
        "password": "TestPass123!"
    }, format="json")
    assert response.status_code == 400


@pytest.mark.django_db
def test_login_success(client, user):
    response = client.post("/auth/login/", {
        "email": "test@example.com",
        "password": "TestPass123!"
    }, format="json")
    assert response.status_code == 200
    assert "access" in response.data
    assert "refresh" in response.data


@pytest.mark.django_db
def test_login_wrong_password_fails(client, user):
    response = client.post("/auth/login/", {
        "email": "test@example.com",
        "password": "wrongpassword"
    }, format="json")
    assert response.status_code == 401


@pytest.mark.django_db
def test_me_endpoint(auth_client, user):
    response = auth_client.get("/auth/me/")
    assert response.status_code == 200
    assert response.data["email"] == "test@example.com"


@pytest.mark.django_db
def test_me_requires_auth(client):
    response = client.get("/auth/me/")
    assert response.status_code == 401