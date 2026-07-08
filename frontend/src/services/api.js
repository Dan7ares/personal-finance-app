import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.error || error.message || 'Error de conexión';
    return Promise.reject(new Error(message));
  }
);

export const accountsAPI = {
  getAll: () => api.get('/accounts'),
  getById: (id) => api.get(`/accounts/${id}`),
  getSummary: () => api.get('/accounts/summary/totals'),
  create: (data) => api.post('/accounts', data),
  update: (id, data) => api.put(`/accounts/${id}`, data),
  delete: (id) => api.delete(`/accounts/${id}`),
};

export const transactionsAPI = {
  getAll: (params) => api.get('/transactions', { params }),
  getById: (id) => api.get(`/transactions/${id}`),
  getCategories: () => api.get('/transactions/categories/list'),
  getMonthlySummary: () => api.get('/transactions/summary/monthly'),
  create: (data) => api.post('/transactions', data),
  update: (id, data) => api.put(`/transactions/${id}`, data),
  delete: (id) => api.delete(`/transactions/${id}`),
};

export const loansAPI = {
  getAll: () => api.get('/loans'),
  getById: (id) => api.get(`/loans/${id}`),
  getStats: () => api.get('/loans/summary/stats'),
  create: (data) => api.post('/loans', data),
  update: (id, data) => api.put(`/loans/${id}`, data),
  delete: (id) => api.delete(`/loans/${id}`),
  addPayment: (id, data) => api.post(`/loans/${id}/payments`, data),
  getPayments: (id) => api.get(`/loans/${id}/payments`),
};

export const investmentsAPI = {
  getAll: () => api.get('/investments'),
  getById: (id) => api.get(`/investments/${id}`),
  getPortfolio: () => api.get('/investments/summary/portfolio'),
  create: (data) => api.post('/investments', data),
  update: (id, data) => api.put(`/investments/${id}`, data),
  delete: (id) => api.delete(`/investments/${id}`),
};

export const savingsAPI = {
  getAll: () => api.get('/savings'),
  getById: (id) => api.get(`/savings/${id}`),
  getStats: () => api.get('/savings/summary/stats'),
  create: (data) => api.post('/savings', data),
  update: (id, data) => api.put(`/savings/${id}`, data),
  delete: (id) => api.delete(`/savings/${id}`),
  addContribution: (id, data) => api.post(`/savings/${id}/contributions`, data),
};

export const budgetAPI = {
  getAll: (params) => api.get('/budget', { params }),
  getComparison: (params) => api.get('/budget/comparison', { params }),
  create: (data) => api.post('/budget', data),
  update: (id, data) => api.put(`/budget/${id}`, data),
  delete: (id) => api.delete(`/budget/${id}`),
};

export const reportsAPI = {
  getSummary: () => api.get('/reports/summary'),
  getMonthly: (params) => api.get('/reports/monthly', { params }),
  getCategories: (params) => api.get('/reports/categories', { params }),
  getNetWorthHistory: () => api.get('/reports/net-worth-history'),
};

export const calculatorsAPI = {
  calculateLoan: (data) => api.post('/calculators/loan', data),
  calculateCompoundInterest: (data) => api.post('/calculators/compound-interest', data),
  calculateInvestmentProjection: (data) => api.post('/calculators/investment-projection', data),
  calculateSavingsGoal: (data) => api.post('/calculators/savings-goal', data),
  calculateInflation: (data) => api.post('/calculators/inflation-adjustment', data),
  calculateROI: (data) => api.post('/calculators/roi', data),
};

export default api;
