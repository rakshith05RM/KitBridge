import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Gates routes behind authentication and, optionally, a role list.
// Backend enforcement is authoritative; this only shapes navigation.
export const ProtectedRoute = ({ roles }) => {
  const { user, checking, isAuthenticated } = useAuth();

  if (checking) {
    return <div className="page-center">Checking your session…</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homeForRole(user.role)} replace />;
  }

  return <Outlet />;
};

export const homeForRole = (role) => {
  switch (role) {
    case 'sports_manager':
      return '/manager/dashboard';
    case 'institution_admin':
      return '/admin/dashboard';
    default:
      return '/student/dashboard';
  }
};
