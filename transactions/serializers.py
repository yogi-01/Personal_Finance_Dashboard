from rest_framework import serializers
from transactions.models import Category, Transaction


class CategorySerializer(serializers.ModelSerializer):
    transaction_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "color", "transaction_count"]

    def get_transaction_count(self, obj):
        return obj.transactions.count()


class TransactionSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    account_name = serializers.CharField(source="account.name", read_only=True)

    class Meta:
        model = Transaction
        fields = [
            "id", "account", "account_name", "category", "category_name",
            "amount", "description", "transaction_type", "date",
            "ai_categorized", "created_at",
        ]
        read_only_fields = ["ai_categorized", "created_at"]


class TransactionCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = ["account", "category", "amount", "description", "transaction_type", "date"]