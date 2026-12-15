import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCurrentUser, selectAuthLoading, updateProfile } from '../../store/slices/authSlice';
import MunicipalShell from './MunicipalShell';
import FormInput from '../../components/common/FormInput';
import Button from '../../components/Button';

function MunicipalProfile() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const isLoading = useAppSelector(selectAuthLoading);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    if (fullName.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }

    try {
      await dispatch(updateProfile({ userId: user.id, updates: { fullName, phone } })).unwrap();
      setFeedback('Officer profile updated successfully.');
    } catch (err) {
      setError(err || 'Unable to update profile.');
    }
  };

  return (
    <MunicipalShell>
      <div className="dashboard-header">
        <div>
          <h1>Municipal Officer Profile</h1>
          <p>Authorized sanitation officer account details.</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '640px' }}>
        {feedback && (
          <div className="notice-banner success" style={{ marginBottom: '16px' }}>
            {feedback}
          </div>
        )}
        {error && (
          <div className="notice-banner error" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <FormInput
            label="Officer Name"
            id="officer-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <FormInput
            label="Official Email"
            id="officer-email"
            value={user?.email || ''}
            onChange={() => {}}
            disabled
          />
          <FormInput
            label="Department"
            id="officer-dept"
            value={user?.department || 'Solid Waste Management Department'}
            onChange={() => {}}
            disabled
          />
          <FormInput
            label="Jurisdiction"
            id="officer-zone"
            value={user?.jurisdiction || 'Municipal Zone'}
            onChange={() => {}}
            disabled
          />
          <FormInput
            label="Contact Phone"
            id="officer-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Save Officer Profile'}
          </Button>
        </form>
      </div>
    </MunicipalShell>
  );
}

export default MunicipalProfile;
