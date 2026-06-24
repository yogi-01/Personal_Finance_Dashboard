import axios from "axios";

const BASE_URL = "http://127.0.0.1:8000";

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "/";
        }
        return Promise.reject(err);
    }
);

export default api;

// Auth
export const register = (email: string, username: string, password: string) =>
    api.post("/auth/register/", { email, username, password });

export const login = async (email: string, password: string) => {
    const res = await api.post("/auth/login/", { email, password });
    localStorage.setItem("token", res.data.access);
    localStorage.setItem("refresh", res.data.refresh);
    return res.data;
};

export const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("refresh");
};

export const getMe = () => api.get("/auth/me/");

// Accounts
export const getAccounts = () => api.get("/api/accounts/");
export const createAccount = (data: object) => api.post("/api/accounts/", data);

// Categories
export const getCategories = () => api.get("/api/categories/");
export const createCategory = (data: object) => api.post("/api/categories/", data);

// Transactions
export const getTransactions = (params?: object) =>
    api.get("/api/transactions/", { params });
export const createTransaction = (data: object) =>
    api.post("/api/transactions/", data);
export const deleteTransaction = (id: number) =>
    api.delete(`/api/transactions/${id}/`);

// Analytics
export const getSummary = () => api.get("/api/transactions/summary/");
export const getMonthly = () => api.get("/api/transactions/monthly/");
export const getInsights = () => api.post("/api/transactions/insights/");