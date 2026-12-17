import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout, selectCurrentUser } from '../store/slices/authSlice';
import { ROLE_LABELS } from '../data/mockData';
import Button from '../components/Button';

function DashboardLayout({ navItems = [], subtitle = '', children }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector(selectCurrentUser);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login', { replace: true });
  };

  return (
    <div className="dashboard-wrapper">
      <div className="container dashboard-shell">
        <aside className="dashboard-sidebar" aria-label="Role dashboard navigation">
          <div className="dashboard-sidebar-top">
            <div>
              <span className="dashboard-role-badge">
                {ROLE_LABELS[user?.role] || 'Portal'}
              </span>
              <div className="dashboard-user-name">{user?.fullName || 'User'}</div>
              <div className="dashboard-user-meta">{subtitle || user?.email}</div>
            </div>

            <button
              type="button"
              className="dashboard-sidebar-toggle"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? 'Hide Menu' : 'Menu'}
            </button>
          </div>

          <nav className={`dashboard-nav ${sidebarOpen ? 'open' : ''}`}>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
              >
                {item.icon && <span aria-hidden="true">{item.icon}</span>}
                <span>{item.label}</span>
              </NavLink>
            ))}

            <div className="dashboard-sidebar-footer">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleLogout}
                style={{ width: '100%' }}
              >
                Sign Out
              </Button>
            </div>
          </nav>
        </aside>

        <section className="dashboard-main">{children}</section>
      </div>
    </div>
  );
}

export default DashboardLayout;
