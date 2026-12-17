import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import {
  selectCurrentUser,
  selectIsAuthenticated,
  selectAuthInitialized,
} from '../store/slices/authSlice';
import { ROLE_DASHBOARD_PATHS } from '../data/mockData';

export function ProtectedRoute({ allowedRoles = [], children }) {
  const location = useLocation();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isInitialized = useAppSelector(selectAuthInitialized);
  const user = useAppSelector(selectCurrentUser);

  if (!isInitialized) {
    return (
      <div className="page">
        <div className="container">
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            Checking authentication...
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    const fallbackPath = ROLE_DASHBOARD_PATHS[user.role] || '/';
    return <Navigate to={fallbackPath} replace />;
  }

  return children || <Outlet />;
}

export function PublicOnlyRoute({ children }) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isInitialized = useAppSelector(selectAuthInitialized);
  const user = useAppSelector(selectCurrentUser);

  if (!isInitialized) {
    return null;
  }

  if (isAuthenticated && user) {
    const targetPath = ROLE_DASHBOARD_PATHS[user.role] || '/';
    return <Navigate to={targetPath} replace />;
  }

  return children || <Outlet />;
}

export default ProtectedRoute;
