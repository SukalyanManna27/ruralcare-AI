import api from './api';

const appointmentService = {
  slots: (doctorId, date) => api.get('/appointments/slots', { params: { doctorId, date } }).then((res) => res.data), // { slots: ['09:00', ...] }
  create: (payload) => api.post('/appointments', payload).then((res) => res.data), // { appointment }
  list: (params) => api.get('/appointments', { params }).then((res) => res.data), // { appointments }
  updateStatus: (id, status) => api.patch(`/appointments/${id}`, { status }).then((res) => res.data),
};

export default appointmentService;
