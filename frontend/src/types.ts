export interface User {
    id: number;
    email: string;
    username: string;
}

export interface Account {
    id: number;
    name: string;
    account_type: "checking" | "savings" | "credit";
    balance: string;
    created_at: string;
}

export interface Category {
    id: number;
    name: string;
    color: string;
    transaction_count: number;
}

export interface Transaction {
    id: number;
    account: number;
    account_name: string;
    category: number | null;
    category_name: string | null;
    amount: string;
    description: string;
    transaction_type: "income" | "expense";
    date: string;
    ai_categorized: boolean;
    created_at: string;
}

export interface Summary {
    total_income: number;
    total_expenses: number;
    total_balance: number;
    top_categories: {
        category__name: string | null;
        category__color: string | null;
        total: number;
        count: number;
    }[];
}

export interface MonthlyData {
    month: string;
    total: number;
}