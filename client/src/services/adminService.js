import api from './api.js';

export const getStats = () => api.get('/admin/stats').then((res) => res.data);
export const getAuditLogs = (limit = 50) => api.get('/admin/audit-logs', { params: { limit } }).then((res) => res.data.logs);
