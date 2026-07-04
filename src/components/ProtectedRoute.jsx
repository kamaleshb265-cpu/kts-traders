import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { currentUser, userProfile } = useAuth();

  if (!currentUser) return <Navigate to="/login" replace />;
  if (allowedRoles && userProfile && !allowedRoles.includes(userProfile.role)) {
    const redirectMap = { admin: '/admin', seller: '/seller', buyer: '/buyer' };
    return <Navigate to={redirectMap[userProfile.role] || '/login'} replace />;
  }
  return children;
}
