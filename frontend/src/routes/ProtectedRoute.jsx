import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles, allowPanitiaAssigned }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Jika halaman panitia dan user memiliki penugasan panitia aktif
  const hasAccess =
    !allowedRoles ||
    allowedRoles.includes(user.role) ||
    (allowPanitiaAssigned && user.has_panitia_access);

  if (!hasAccess) {
    // Redirect ke dashboard sesuai role
    const dashboardRoutes = {
      admin: '/admin/dashboard',
      panitia: '/panitia/dashboard',
      mahasiswa: '/mahasiswa/dashboard',
      dosen: '/dosen/dashboard',
    };
    return <Navigate to={dashboardRoutes[user.role] || '/login'} replace />;
  }

  return children;
};

export default ProtectedRoute;
