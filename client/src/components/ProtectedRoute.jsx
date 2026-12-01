import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_HOME } from '../utils/constants.js';
import { Spinner } from './ui.jsx';

// Wraps a group of routes. `role` is the only role allowed inside.
//  - not logged in      -> go to /login
//  - wrong role         -> go to that user's own dashboard
// (The server also enforces this; the frontend check is for a clean experience.)
export default function ProtectedRoute({ role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner text="Checking your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (role && user.role !== role) return <Navigate to={ROLE_HOME[user.role]} replace />;
  return <Outlet />;
}
