import api from './api';

const referralService = {
  create: (payload) => api.post('/referrals', payload).then((res) => res.data), // { referral }
  list: (params) => api.get('/referrals', { params }).then((res) => res.data), // { referrals }
  get: (id) => api.get(`/referrals/${id}`).then((res) => res.data),
  updateStatus: (id, status, note) => api.patch(`/referrals/${id}/status`, { status, note }).then((res) => res.data),
};

export default referralService;
