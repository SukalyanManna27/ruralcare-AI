// Sidebar links for each role. To add a new page: add the route in AppRoutes.jsx and a link here.
export const NAV_ITEMS = {
  PATIENT: [
    { to: '/patient', label: 'Dashboard', end: true },
    { to: '/patient/profile', label: 'My profile' },
    { to: '/patient/history', label: 'Medical history' },
    { to: '/patient/appointments', label: 'Appointments' },
    { to: '/patient/referrals', label: 'Referrals' },
    { to: '/patient/followups', label: 'Follow-ups' },
  ],
  HEALTH_WORKER: [
    { to: '/healthworker', label: 'Dashboard', end: true },
    { to: '/healthworker/patients', label: 'Patients' },
    { to: '/healthworker/patients/new', label: 'Register patient' },
    { to: '/healthworker/appointments', label: 'Appointments' },
    { to: '/healthworker/referrals', label: 'Referrals' },
    { to: '/healthworker/followups', label: 'Follow-ups' },
  ],
  DOCTOR: [
    { to: '/doctor', label: 'Dashboard', end: true },
    { to: '/doctor/patients', label: 'My patients' },
    { to: '/doctor/referrals', label: 'Referrals' },
    { to: '/doctor/appointments', label: 'Appointments' },
    { to: '/doctor/availability', label: 'My availability' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/facilities', label: 'Facilities' },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/analytics', label: 'Analytics' },
  ],
};
