import { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  logout,
  selectCurrentUser,
  selectIsAuthenticated,
} from '../store/slices/authSlice';
import { ROLES, ROLE_DASHBOARD_PATHS, ROLE_LABELS } from '../data/mockData';

function Navbar() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const user = useAppSelector(selectCurrentUser);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const headerRef = useRef(null);

  const handleToggle = () => {
    setIsMenuOpen((prev) => !prev);
  };

  const handleLinkClick = () => {
    setIsMenuOpen(false);
  };

  const handleLogout = async () => {
    setIsMenuOpen(false);
    await dispatch(logout());
    navigate('/login', { replace: true });
  };

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };
    const handleOutsideClick = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isMenuOpen]);

  const dashboardPath = user ? ROLE_DASHBOARD_PATHS[user.role] || '/' : '/login';

  return (
    <header className="navbar" ref={headerRef}>
      <div className="container navbar-inner">
        <NavLink to="/" className="navbar-brand" onClick={handleLinkClick}>
          <span className="navbar-brand-mark" aria-hidden="true">
            ♻
          </span>
          <span className="navbar-brand-text">
            <span className="navbar-brand-name">
              <span>Smart</span>Sanitization
            </span>
            <span className="navbar-brand-sub">Municipal Waste Portal</span>
          </span>
        </NavLink>

        <nav
          id="primary-navigation"
          className={isMenuOpen ? 'navbar-links open' : 'navbar-links'}
          aria-label="Primary navigation"
        >
          <NavLink to="/" end onClick={handleLinkClick}>
            Home
          </NavLink>
          <NavLink to="/track" onClick={handleLinkClick}>
            Track Complaint
          </NavLink>

          {isAuthenticated && user ? (
            <>
              <NavLink to={dashboardPath} onClick={handleLinkClick}>
                My Dashboard
              </NavLink>
              {user.role === ROLES.CITIZEN && (
                <NavLink to="/citizen/report" onClick={handleLinkClick}>
                  Report Garbage
                </NavLink>
              )}

              <div className="navbar-actions">
                <span className="navbar-user-chip" title={user.email}>
                  {user.fullName} · {ROLE_LABELS[user.role] || user.role}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="navbar-actions">
              <NavLink to="/login" onClick={handleLinkClick}>
                Login
              </NavLink>
              <Link to="/register" className="btn btn-secondary btn-sm" onClick={handleLinkClick}>
                Register
              </Link>
              <Link to="/citizen/report" className="btn btn-primary btn-sm" onClick={handleLinkClick}>
                Report Garbage
              </Link>
            </div>
          )}
        </nav>

        <button
          type="button"
          className="navbar-toggle"
          onClick={handleToggle}
          aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMenuOpen}
          aria-controls="primary-navigation"
        >
          {isMenuOpen ? '✕' : '☰'}
        </button>
      </div>
    </header>
  );
}

export default Navbar;
