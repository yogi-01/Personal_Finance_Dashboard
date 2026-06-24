import pytest
from unittest.mock import patch
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from accounts.models import Account
from transactions.models import Category, Transaction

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
def account(db, user):
    return Account.objects.create(user=user, name="Test Account", account_type="checking", balance=1000)


@pytest.fixture
def category(db, user):
    return Category.objects.create(user=user, name="Food", color="#3b82f6")


@pytest.mark.django_db
def test_create_transaction_manual_category(auth_client, account, category):
    response = auth_client.post("/api/transactions/", {
        "account": account.id,
        "category": category.id,
        "amount": "50.00",
        "description": "Grocery run",
        "transaction_type": "expense",
        "date": "2026-06-24"
    }, format="json")
    assert response.status_code == 201

    # fetch the created transaction to get the full read serializer response
    transaction_id = response.data["id"] if "id" in response.data else None
    if transaction_id:
        detail = auth_client.get(f"/api/transactions/{transaction_id}/")
        assert detail.data["amount"] == "50.00"
        assert detail.data["ai_categorized"] == False
    else:
        # fallback: check via list endpoint
        list_response = auth_client.get("/api/transactions/")
        assert any(t["description"] == "Grocery run" for t in list_response.data)


@pytest.mark.django_db
@patch("transactions.views.get_ai_category", return_value=(None, False))
def test_create_transaction_ai_categorization_called(mock_ai, auth_client, account, category):
    response = auth_client.post("/api/transactions/", {
        "account": account.id,
        "amount": "30.00",
        "description": "WHOLEFDS MKT",
        "transaction_type": "expense",
        "date": "2026-06-24"
    }, format="json")
    assert response.status_code == 201
    mock_ai.assert_called_once()


@pytest.mark.django_db
def test_expense_reduces_account_balance(auth_client, account, category):
    initial_balance = float(account.balance)
    auth_client.post("/api/transactions/", {
        "account": account.id,
        "category": category.id,
        "amount": "100.00",
        "description": "Test expense",
        "transaction_type": "expense",
        "date": "2026-06-24"
    }, format="json")
    account.refresh_from_db()
    assert float(account.balance) == initial_balance - 100.00


@pytest.mark.django_db
def test_income_increases_account_balance(auth_client, account, category):
    initial_balance = float(account.balance)
    auth_client.post("/api/transactions/", {
        "account": account.id,
        "category": category.id,
        "amount": "500.00",
        "description": "Salary",
        "transaction_type": "income",
        "date": "2026-06-24"
    }, format="json")
    account.refresh_from_db()
    assert float(account.balance) == initial_balance + 500.00


@pytest.mark.django_db
def test_filter_transactions_by_type(auth_client, account, category, user):
    Transaction.objects.create(user=user, account=account, category=category, amount=50, description="Expense", transaction_type="expense", date="2026-06-24")
    Transaction.objects.create(user=user, account=account, category=category, amount=200, description="Income", transaction_type="income", date="2026-06-24")

    response = auth_client.get("/api/transactions/?type=expense")
    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["transaction_type"] == "expense"


@pytest.mark.django_db
def test_summary_endpoint(auth_client, account, category, user):
    Transaction.objects.create(user=user, account=account, category=category, amount=100, description="Expense", transaction_type="expense", date="2026-06-24")
    Transaction.objects.create(user=user, account=account, category=category, amount=500, description="Income", transaction_type="income", date="2026-06-24")

    response = auth_client.get("/api/transactions/summary/")
    assert response.status_code == 200
    assert float(response.data["total_expenses"]) == 100.0
    assert float(response.data["total_income"]) == 500.0


@pytest.mark.django_db
def test_transactions_scoped_to_user(auth_client, account, category, user):
    other_user = User.objects.create_user(email="other@example.com", username="other", password="pass")
    other_account = Account.objects.create(user=other_user, name="Other", account_type="checking", balance=0)
    other_category = Category.objects.create(user=other_user, name="Other Cat", color="#000")

    Transaction.objects.create(user=user, account=account, category=category, amount=50, description="Mine", transaction_type="expense", date="2026-06-24")
    Transaction.objects.create(user=other_user, account=other_account, category=other_category, amount=50, description="Theirs", transaction_type="expense", date="2026-06-24")

    response = auth_client.get("/api/transactions/")
    assert len(response.data) == 1
    assert response.data[0]["description"] == "Mine"