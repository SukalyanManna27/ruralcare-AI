import api from './api';

const userService = {
  // Admin only
  list: (params) => api.get('/users', { params }).then((res) => res.data), // { users }
  create: (payload) => api.post('/users', payload).then((res) => res.data),
  update: (id, payload) => api.put(`/users/${id}`, payload).then((res) => res.data),
  // Doctor (own) or admin
  updateAvailability: (id, availability) => api.put(`/users/${id}/availability`, { availability }).then((res) => res.data),
  // Any staff member: a short list of active doctors or health workers for dropdowns
  staff: (params) => api.get('/users/staff', { params }).then((res) => res.data), // { users }
};

export default userService;
