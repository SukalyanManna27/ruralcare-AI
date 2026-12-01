import api from './api';

// Every service function returns response.data, so pages receive plain objects like { user, token }.
const authService = {
  login: (credentials) => api.post('/auth/login', credentials).then((res) => res.data),
  register: (payload) => api.post('/auth/register', payload).then((res) => res.data),
  me: () => api.get('/auth/me').then((res) => res.data),
};

export default authService;
