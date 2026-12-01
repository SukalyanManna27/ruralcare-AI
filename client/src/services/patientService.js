import api from './api';

const patientService = {
  search: (search = '') => api.get('/patients', { params: { search } }).then((res) => res.data), // { patients }
  get: (id) => api.get(`/patients/${id}`).then((res) => res.data), // { patient, medicalRecords, consultations, referrals, followUps }
  create: (payload) => api.post('/patients', payload).then((res) => res.data), // { patient }
  update: (id, payload) => api.put(`/patients/${id}`, payload).then((res) => res.data),
  addMedicalRecord: (id, payload) => api.post(`/patients/${id}/medical-records`, payload).then((res) => res.data),
  consultations: (id) => api.get(`/patients/${id}/consultations`).then((res) => res.data), // { consultations }
};

export default patientService;
