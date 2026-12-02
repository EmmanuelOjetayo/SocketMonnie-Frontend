import { apiClient } from "./apiClient";

export async function listCapital(params = {}) { const q = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => v && q.append(k, v)); return apiClient.get(`/admin/financial/capital?${q.toString()}`); }
export async function createCapital(payload) { return apiClient.post("/admin/financial/capital", payload); }
export async function updateCapital(id, payload) { return apiClient.patch(`/admin/financial/capital/${id}`, payload); }
export async function listExpenses(params = {}) { const q = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => v && q.append(k, v)); return apiClient.get(`/admin/financial/expenses?${q.toString()}`); }
export async function createExpense(payload) { return apiClient.post("/admin/financial/expenses", payload); }
export async function updateExpense(id, payload) { return apiClient.patch(`/admin/financial/expenses/${id}`, payload); }
export async function reverseExpense(id, reason) { return apiClient.post(`/admin/financial/expenses/${id}/reverse`, { reason }); }
export async function listExpenseCategories() { return apiClient.get("/admin/financial/expense-categories"); }
export async function getFinancialAnalytics(params = {}) { const q = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => v && q.append(k, v)); return apiClient.get(`/admin/financial/analytics?${q.toString()}`); }
