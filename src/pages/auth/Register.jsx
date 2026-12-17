import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { register, clearAuthError, selectAuthLoading, selectAuthError } from '../../store/slices/authSlice';
import FormInput from '../../components/common/FormInput';
import FormTextarea from '../../components/common/FormTextarea';
import Button from '../../components/Button';

function Register() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const isLoading = useAppSelector(selectAuthLoading);
  const authError = useAppSelector(selectAuthError);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    address: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};

    if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!formData.email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!formData.phone.trim()) {
      nextErrors.phone = 'Phone number is required.';
    } else if (!/^[0-9+\-\s]{8,15}$/.test(formData.phone.trim())) {
      nextErrors.phone = 'Enter a valid 8–15 digit phone number.';
    }
    if (!formData.password || formData.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    if (formData.confirmPassword !== formData.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (!formData.address.trim() || formData.address.trim().length < 5) {
      nextErrors.address = 'Please provide your residential address.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      await dispatch(register(formData)).unwrap();
      navigate('/citizen/dashboard', { replace: true });
    } catch {
      // Error surfaced via authError from Redux state
    }
  };

  return (
    <section className="auth-page">
      <div className="container">
        <div className="auth-shell">
          <aside className="auth-info-panel">
            <div>
              <span className="civic-alert-pill" style={{ marginBottom: '14px', display: 'inline-block' }}>
                Citizen Registration
              </span>
              <h1>Create Your Citizen Account</h1>
              <p>
                Register once to report uncollected garbage in your neighborhood, follow real-time
                municipal dispatch updates, and verify completed cleanups.
              </p>
            </div>

            <ul className="auth-checklist">
              <li>
                <span aria-hidden="true">✓</span>
                <span>Private personal dashboard for your submitted complaints</span>
              </li>
              <li>
                <span aria-hidden="true">✓</span>
                <span>Unique tracking ID generated for every garbage report</span>
              </li>
              <li>
                <span aria-hidden="true">✓</span>
                <span>View after-cleaning verification photos and resolution timestamps</span>
              </li>
            </ul>

            <p style={{ fontSize: '0.82rem', color: '#a7f3d0' }}>
              Your contact details and personal complaint records are isolated from other citizen
              accounts.
            </p>
          </aside>

          <div className="auth-card">
            <div className="auth-card-header">
              <h2>Citizen Registration</h2>
              <p>Fill in your details to register for SmartSanitization.</p>
            </div>

            {authError && (
              <div className="auth-alert-error" role="alert">
                {authError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <FormInput
                label="Full Name"
                id="register-full-name"
                name="fullName"
                required
                placeholder="e.g. Aarav Sharma"
                value={formData.fullName}
                onChange={handleChange('fullName')}
                error={errors.fullName}
              />

              <div className="grid-2">
                <FormInput
                  label="Email Address"
                  id="register-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange('email')}
                  error={errors.email}
                />

                <FormInput
                  label="Phone Number"
                  id="register-phone"
                  name="phone"
                  type="tel"
                  required
                  placeholder="e.g. 9876543210"
                  value={formData.phone}
                  onChange={handleChange('phone')}
                  error={errors.phone}
                />
              </div>

              <div className="grid-2">
                <FormInput
                  label="Password"
                  id="register-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
                  value={formData.password}
                  onChange={handleChange('password')}
                  error={errors.password}
                />

                <FormInput
                  label="Confirm Password"
                  id="register-confirm-password"
                  name="confirmPassword"
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  value={formData.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                  error={errors.confirmPassword}
                />
              </div>

              <FormTextarea
                label="Residential Address"
                id="register-address"
                name="address"
                required
                rows={3}
                placeholder="House/Flat No., Street, Locality, City"
                value={formData.address}
                onChange={handleChange('address')}
                error={errors.address}
              />

              <Button
                variant="primary"
                size="lg"
                type="submit"
                disabled={isLoading}
                style={{ width: '100%', marginTop: '6px' }}
              >
                {isLoading ? 'Creating Account...' : 'Register Citizen Account'}
              </Button>
            </form>

            <div className="auth-footer-link">
              Already have an account? <Link to="/login">Sign In here</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Register;
