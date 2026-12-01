import api from './api';

const followUpService = {
  create: (payload) => api.post('/followups', payload).then((res) => res.data),
  // bucket: today | overdue | upcoming | completed | missed. Each item has a calculated displayStatus.
  list: (params) => api.get('/followups', { params }).then((res) => res.data), // { followUps }
  update: (id, payload) => api.patch(`/followups/${id}`, payload).then((res) => res.data),
};

export default followUpService;
