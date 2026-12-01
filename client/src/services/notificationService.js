import api from './api';

const notificationService = {
  list: () => api.get('/notifications').then((res) => res.data), // { notifications }
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((res) => res.data),
  markAllRead: () => api.patch('/notifications/read-all').then((res) => res.data),
};

export default notificationService;
