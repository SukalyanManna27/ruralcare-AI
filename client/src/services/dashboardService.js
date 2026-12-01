import api from './api';

const dashboardService = {
  doctor: () => api.get('/dashboard/doctor').then((res) => res.data),
  healthWorker: () => api.get('/dashboard/healthworker').then((res) => res.data),
  patient: () => api.get('/dashboard/patient').then((res) => res.data),
  admin: () => api.get('/dashboard/admin').then((res) => res.data),
  auditLogs: () => api.get('/dashboard/audit-logs').then((res) => res.data), // { logs }
};

export default dashboardService;
