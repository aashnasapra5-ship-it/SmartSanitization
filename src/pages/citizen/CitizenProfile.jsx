import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCurrentUser, selectAuthLoading, updateProfile } from '../../store/slices/authSlice';
import CitizenShell from './CitizenShell';
import FormInput from '../../components/common/FormInput';
import FormTextarea from '../../components/common/FormTextarea';
import Button from '../../components/Button';

function CitizenProfile() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const isLoading = useAppSelector(selectAuthLoading);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState('');
  const [saveError, setSaveError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback('');
    setSaveError('');

    const nextErrors = {};
    if (fullName.trim().length < 2) nextErrors.fullName = 'Full name must be at least 2 characters.';
    if (!/^[0-9+\-\s]{8,15}$/.test(phone.trim())) nextErrors.phone = 'Enter a valid phone number.';
    if (address.trim().length < 5) nextErrors.address = 'Please provide your address.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      await dispatch(
        updateProfile({
          userId: user.id,
          updates: { fullName, phone, address },
        })
      ).unwrap();
      setFeedback('Profile updated successfully.');
    } catch (err) {
      setSaveError(err || 'Failed to update profile.');
    }
  };

  return (
    <CitizenShell>
      <div className="dashboard-header">
        <div>
          <h1>Citizen Profile</h1>
          <p>Manage your contact information and residential address.</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '640px' }}>
        {feedback && (
          <div className="notice-banner success" style={{ marginBottom: '18px' }}>
            {feedback}
          </div>
        )}
        {saveError && (
          <div className="notice-banner error" style={{ marginBottom: '18px' }}>
            {saveError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <FormInput
            label="Full Name"
            id="profile-fullname"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={errors.fullName}
            required
          />

          <FormInput
            label="Email Address"
            id="profile-email"
            value={user?.email || ''}
            onChange={() => {}}
            disabled
            helperText="Email address cannot be changed."
          />

          <FormInput
            label="Phone Number"
            id="profile-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={errors.phone}
            required
          />

          <FormTextarea
            label="Residential Address"
            id="profile-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            error={errors.address}
            required
          />

          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Save Profile Changes'}
          </Button>
        </form>
      </div>
    </CitizenShell>
  );
}

export default CitizenProfile;
