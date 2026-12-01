import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Loading } from '../components/ui';
import { ROLE_HOME } from '../utils/constants';
import ProtectedRoute from './ProtectedRoute';

import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';

import PatientDashboard from '../pages/patient/Dashboard';
import PatientProfile from '../pages/patient/Profile';
import PatientMedicalHistory from '../pages/patient/MedicalHistory';
import PatientAppointments from '../pages/patient/Appointments';
import PatientReferrals from '../pages/patient/Referrals';
import PatientFollowUps from '../pages/patient/FollowUps';

import HWDashboard from '../pages/healthworker/Dashboard';
import HWPatients from '../pages/healthworker/Patients';
import HWNewPatient from '../pages/healthworker/NewPatient';
import HWPatientDetails from '../pages/healthworker/PatientDetails';
import HWConsultation from '../pages/healthworker/Consultation';
import HWAIAssessment from '../pages/healthworker/AIAssessment';
import HWAppointments from '../pages/healthworker/Appointments';
import HWReferrals from '../pages/healthworker/Referrals';
import HWFollowUps from '../pages/healthworker/FollowUps';

import DoctorDashboard from '../pages/doctor/Dashboard';
import DoctorPatients from '../pages/doctor/Patients';
import DoctorPatientDetails from '../pages/doctor/PatientDetails';
import DoctorConsultation from '../pages/doctor/Consultation';
import DoctorReferrals from '../pages/doctor/Referrals';
import DoctorAppointments from '../pages/doctor/Appointments';
import DoctorAvailability from '../pages/doctor/Availability';

import AdminDashboard from '../pages/admin/Dashboard';
import AdminFacilities from '../pages/admin/Facilities';
import AdminUsers from '../pages/admin/Users';
import AdminAnalytics from '../pages/admin/Analytics';

// Every URL in the app. Each role lives under its own prefix and is guarded by ProtectedRoute.
export default function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute role="PATIENT" />}>
        <Route path="/patient" element={<Layout />}>
          <Route index element={<PatientDashboard />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="history" element={<PatientMedicalHistory />} />
          <Route path="appointments" element={<PatientAppointments />} />
          <Route path="referrals" element={<PatientReferrals />} />
          <Route path="followups" element={<PatientFollowUps />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="HEALTH_WORKER" />}>
        <Route path="/healthworker" element={<Layout />}>
          <Route index element={<HWDashboard />} />
          <Route path="patients" element={<HWPatients />} />
          <Route path="patients/new" element={<HWNewPatient />} />
          <Route path="patients/:id" element={<HWPatientDetails />} />
          <Route path="patients/:id/edit" element={<HWNewPatient />} />
          <Route path="patients/:patientId/consultation/new" element={<HWConsultation />} />
          <Route path="consultations/:id" element={<HWConsultation />} />
          <Route path="consultations/:id/assessment" element={<HWAIAssessment />} />
          <Route path="appointments" element={<HWAppointments />} />
          <Route path="referrals" element={<HWReferrals />} />
          <Route path="followups" element={<HWFollowUps />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="DOCTOR" />}>
        <Route path="/doctor" element={<Layout />}>
          <Route index element={<DoctorDashboard />} />
          <Route path="patients" element={<DoctorPatients />} />
          <Route path="patients/:id" element={<DoctorPatientDetails />} />
          <Route path="consultations/:id" element={<DoctorConsultation />} />
          <Route path="referrals" element={<DoctorReferrals />} />
          <Route path="appointments" element={<DoctorAppointments />} />
          <Route path="availability" element={<DoctorAvailability />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="ADMIN" />}>
        <Route path="/admin" element={<Layout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="facilities" element={<AdminFacilities />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="analytics" element={<AdminAnalytics />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={user ? ROLE_HOME[user.role] : '/login'} replace />} />
    </Routes>
  );
}
