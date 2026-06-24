import os
from decimal import Decimal
from groq import Groq
from django.core.cache import cache
from django.db.models import Sum, Count
from django.db.models.functions import TruncMonth
from rest_framework import viewsets, generics, permissions
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.models import Account
from transactions.models import Category, Transaction
from transactions.serializers import (
    CategorySerializer,
    TransactionSerializer,
    TransactionCreateSerializer,
)


def get_ai_category(description: str, categories: list) -> tuple[int | None, bool]:
    if not categories:
        return None, False

    category_list = "\n".join([f"- {c.id}: {c.name}" for c in categories])
    prompt = f"""You are categorizing a financial transaction.

Transaction description: "{description}"

Available categories:
{category_list}

Reply with ONLY the category ID number that best matches this transaction.
If none match, reply with 0.
Reply with just the number, nothing else."""

    try:
        client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=10,
            temperature=0,
        )
        response_text = response.choices[0].message.content.strip()
        category_id = int(response_text)
        if category_id == 0:
            return None, False
        return category_id, True
    except Exception:
        return None, False


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer

    def get_queryset(self):
        return Category.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class TransactionViewSet(viewsets.ModelViewSet):
    def get_queryset(self):
        qs = Transaction.objects.filter(user=self.request.user).select_related(
            "account", "category"
        )
        category = self.request.query_params.get("category")
        account = self.request.query_params.get("account")
        transaction_type = self.request.query_params.get("type")
        month = self.request.query_params.get("month")

        if category:
            qs = qs.filter(category_id=category)
        if account:
            qs = qs.filter(account_id=account)
        if transaction_type:
            qs = qs.filter(transaction_type=transaction_type)
        if month:
            qs = qs.filter(date__startswith=month)

        return qs

    def get_serializer_class(self):
        if self.action in ["create", "update", "partial_update"]:
            return TransactionCreateSerializer
        return TransactionSerializer

    def perform_create(self, serializer):
        user = self.request.user
        categories = list(Category.objects.filter(user=user))
        description = self.request.data.get("description", "")

        category_id, ai_categorized = get_ai_category(description, categories)

        transaction = serializer.save(
            user=user,
            category_id=category_id,
            ai_categorized=ai_categorized,
        )

        # update account balance
        account = transaction.account
        if transaction.transaction_type == "income":
            account.balance += Decimal(str(transaction.amount))
        else:
            account.balance -= Decimal(str(transaction.amount))
        account.save()

        # invalidate cached summary for this user
        cache.delete(f"summary_{user.id}")
        cache.delete(f"monthly_{user.id}")

    @action(detail=False, methods=["get"])
    def summary(self, request):
        cache_key = f"summary_{request.user.id}"
        cached = cache.get(cache_key)
        if cached:
            return Response(cached)

        transactions = Transaction.objects.filter(user=request.user)

        total_income = transactions.filter(
            transaction_type="income"
        ).aggregate(total=Sum("amount"))["total"] or 0

        total_expenses = transactions.filter(
            transaction_type="expense"
        ).aggregate(total=Sum("amount"))["total"] or 0

        by_category = (
            transactions.filter(transaction_type="expense")
            .values("category__name", "category__color")
            .annotate(total=Sum("amount"), count=Count("id"))
            .order_by("-total")[:5]
        )

        total_balance = Account.objects.filter(
            user=request.user
        ).aggregate(total=Sum("balance"))["total"] or 0

        data = {
            "total_income": total_income,
            "total_expenses": total_expenses,
            "total_balance": total_balance,
            "top_categories": list(by_category),
        }

        cache.set(cache_key, data, timeout=300)
        return Response(data)

    @action(detail=False, methods=["get"])
    def monthly(self, request):
        cache_key = f"monthly_{request.user.id}"
        cached = cache.get(cache_key)
        if cached:
            return Response(cached)

        monthly_data = (
            Transaction.objects.filter(user=request.user, transaction_type="expense")
            .annotate(month=TruncMonth("date"))
            .values("month")
            .annotate(total=Sum("amount"))
            .order_by("month")
        )

        data = [
            {
                "month": item["month"].strftime("%Y-%m"),
                "total": item["total"],
            }
            for item in monthly_data
        ]

        cache.set(cache_key, data, timeout=300)
        return Response(data)

    @action(detail=False, methods=["post"])
    def insights(self, request):
        transactions = Transaction.objects.filter(
            user=request.user, transaction_type="expense"
        ).select_related("category").order_by("-date")[:50]

        if not transactions:
            return Response({"insight": "No transactions found to analyze."})

        transaction_summary = "\n".join([
            f"- {t.date}: {t.description} ${t.amount} ({t.category.name if t.category else 'Uncategorized'})"
            for t in transactions
        ])

        prompt = f"""Analyze these recent financial transactions and provide 3-4 sentences of personalized spending insights.
Be specific about patterns, amounts, and actionable suggestions.

Transactions:
{transaction_summary}

Provide a concise, helpful analysis:"""

        try:
            from groq import Groq
            client = Groq(api_key=os.getenv("GROQ_API_KEY"))
            response = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=300,
                temperature=0.3,
            )
            insight = response.choices[0].message.content.strip()
            return Response({"insight": insight})
        except Exception as e:
            return Response({"insight": "Unable to generate insights at this time."})