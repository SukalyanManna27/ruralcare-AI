import api from './api';

const consultationService = {
  create: (payload) => api.post('/consultations', payload).then((res) => res.data), // { consultation }
  get: (id) => api.get(`/consultations/${id}`).then((res) => res.data), // { consultation }
  list: (params) => api.get('/consultations', { params }).then((res) => res.data), // { consultations }
  update: (id, payload) => api.put(`/consultations/${id}`, payload).then((res) => res.data),
  // Health worker hands the case to a doctor and chooses the queue priority themselves.
  sendToDoctor: (id, payload) => api.post(`/consultations/${id}/send`, payload).then((res) => res.data),
  // Doctor records the official clinical decision.
  recordDecision: (id, payload) => api.post(`/consultations/${id}/decision`, payload).then((res) => res.data),
};

export default consultationService;
