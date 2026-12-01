import api from './api';

const facilityService = {
  list: (params) => api.get('/facilities', { params }).then((res) => res.data), // { facilities }
  get: (id) => api.get(`/facilities/${id}`).then((res) => res.data), // { facility, doctors }
  create: (payload) => api.post('/facilities', payload).then((res) => res.data),
  update: (id, payload) => api.put(`/facilities/${id}`, payload).then((res) => res.data),
};

export default facilityService;
