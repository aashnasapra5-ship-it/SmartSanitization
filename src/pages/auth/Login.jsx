import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { login, clearAuthError, selectAuthLoading, selectAuthError } from '../../store/slices/authSlice';
import { ROLES, ROLE_DASHBOARD_PATHS } from '../../data/mockData';
import { DEMO_ACCOUNTS } from '../../services/authService';
import FormInput from '../../components/common/FormInput';
import Button from '../../components/Button';

const ROLE_TABS = [
  {
    role: ROLES.CITIZEN,
    label: 'Citizen',
    title: 'Citizen Portal Login',
    subtitle: 'Report garbage issues in your area and track your submitted complaints.',
    highlights: [
      'Submit garbage reports with photo and GPS pin',
      'Track only your private complaint records',
      'Inspect after-cleaning photos once verified',
    ],
  },
  {
    role: ROLES.MUNICIPAL,
    label: 'Municipal Officer',
    title: 'Municipal Officer Login',
    subtitle: 'Review incoming garbage complaints, dispatch workers, and verify cleanups.',
    highlights: [
      'Monitor all ward complaints and status queues',
      'Assign sanitation employees and collection vehicles',
      'Approve or reject employee completion photographs',
    ],
  },
  {
    role: ROLES.EMPLOYEE,
    label: 'Sanitation Employee',
    title: 'Sanitation Employee Login',
    subtitle: 'View your assigned cleanup tasks, navigate to sites, and upload completion proof.',
    highlights: [
      'View only tasks assigned to your account',
      'Start cleanup and follow map directions to site',
      'Upload after-cleaning photos for officer verification',
    ],
  },
];

function Login() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { role: routeRole } = useParams();
  const [searchParams] = useSearchParams();

  const isLoading = useAppSelector(selectAuthLoading);
  const authError = useAppSelector(selectAuthError);

  const requestedRole = routeRole || searchParams.get('role');
  const initialRole = ROLE_TABS.some((t) => t.role === requestedRole)
    ? requestedRole
    : ROLES.CITIZEN;

  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    if (requestedRole && ROLE_TABS.some((t) => t.role === requestedRole)) {
      setSelectedRole(requestedRole);
    }
  }, [requestedRole]);

  useEffect(() => {
    dispatch(clearAuthError());
  }, [selectedRole, dispatch]);

  const activeTab = ROLE_TABS.find((t) => t.role === selectedRole) || ROLE_TABS[0];
  const demoAccount = DEMO_ACCOUNTS.find((acc) => acc.role === selectedRole);

  const validate = () => {
    const nextErrors = {};
    if (!email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Password is required.';
    }
    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const result = await dispatch(
        login({
          email: email.trim(),
          password,
          expectedRole: selectedRole,
        })
      ).unwrap();

      const targetPath = ROLE_DASHBOARD_PATHS[result.user.role] || '/';
      navigate(targetPath, { replace: true });
    } catch {
      // Error state is handled by authSlice and displayed via authError
    }
  };

  const handleFillDemo = () => {
    if (!demoAccount) return;
    setEmail(demoAccount.email);
    setPassword(demoAccount.secret);
    setFormErrors({});
    dispatch(clearAuthError());
  };

  return (
    <section className="auth-page">
      <div className="container">
        <div className="auth-shell">
          <aside className="auth-info-panel">
            <div>
              <span className="civic-alert-pill" style={{ marginBottom: '14px', display: 'inline-block' }}>
                Role-Based Access
              </span>
              <h1>{activeTab.title}</h1>
              <p>{activeTab.subtitle}</p>
            </div>

            <ul className="auth-checklist">
              {activeTab.highlights.map((item) => (
                <li key={item}>
                  <span aria-hidden="true">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </aside>

          <div className="auth-card">
            <div className="auth-card-header">
              <h2>Sign In to SmartSanitization</h2>
              <p>Select your portal role and enter your account credentials.</p>
            </div>

            <div
              className="role-tabs"
              role="tablist"
              aria-label="Select user role"
              onKeyDown={(e) => {
                const idx = ROLE_TABS.findIndex((t) => t.role === selectedRole);
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setSelectedRole(ROLE_TABS[(idx + 1) % ROLE_TABS.length].role);
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setSelectedRole(ROLE_TABS[(idx - 1 + ROLE_TABS.length) % ROLE_TABS.length].role);
                }
              }}
            >
              {ROLE_TABS.map((tab) => (
                <button
                  key={tab.role}
                  type="button"
                  role="tab"
                  aria-selected={selectedRole === tab.role}
                  className={`role-tab ${selectedRole === tab.role ? 'active' : ''}`}
                  onClick={() => setSelectedRole(tab.role)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {authError && (
              <div className="auth-alert-error" role="alert">
                {authError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <FormInput
                label="Email Address"
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (formErrors.email) setFormErrors((prev) => ({ ...prev, email: '' }));
                }}
                error={formErrors.email}
              />

              <FormInput
                label="Password"
                id="login-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (formErrors.password) setFormErrors((prev) => ({ ...prev, password: '' }));
                }}
                error={formErrors.password}
              />

              <Button
                variant="primary"
                size="lg"
                type="submit"
                disabled={isLoading}
                style={{ width: '100%', marginTop: '6px' }}
              >
                {isLoading ? 'Signing In...' : `Sign In as ${activeTab.label}`}
              </Button>
            </form>

            {demoAccount && (
              <div className="demo-box">
                <div className="demo-box-header">
                  <span className="demo-box-title">{demoAccount.label} Account</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleFillDemo}
                  >
                    Use Demo Credentials
                  </button>
                </div>
                <div>
                  <strong>Email:</strong> <code>{demoAccount.email}</code>
                </div>
                <div>
                  <strong>Password:</strong> <code>{demoAccount.secret}</code>
                </div>
              </div>
            )}

            <div className="auth-footer-link">
              {selectedRole === ROLES.CITIZEN ? (
                <>
                  New citizen? <Link to="/register">Create a Citizen Account</Link>
                </>
              ) : (
                <span>
                  Municipal Officer and Sanitation Employee accounts are provisioned by the
                  Municipal Administration.
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Login;
