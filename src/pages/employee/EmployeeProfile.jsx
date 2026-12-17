import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCurrentUser, selectAuthLoading, updateProfile } from '../../store/slices/authSlice';
import EmployeeShell from './EmployeeShell';
import FormInput from '../../components/common/FormInput';
import Button from '../../components/Button';

function EmployeeProfile() {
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
      setError('Full name must be at least 2 characters.');
      return;
    }

    try {
      await dispatch(updateProfile({ userId: user.id, updates: { fullName, phone } })).unwrap();
      setFeedback('Employee profile updated.');
    } catch (err) {
      setError(err || 'Could not update profile.');
    }
  };

  return (
    <EmployeeShell>
      <div className="dashboard-header">
        <div>
          <h1>Employee Profile</h1>
          <p>Your municipal sanitation staff credentials and assigned zone.</p>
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
            label="Employee ID"
            id="emp-id"
            value={user?.id || ''}
            onChange={() => {}}
            disabled
          />
          <FormInput
            label="Full Name"
            id="emp-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <FormInput
            label="Assigned Area"
            id="emp-area"
            value={user?.assignedArea || 'Ward Operations'}
            onChange={() => {}}
            disabled
          />
          <FormInput
            label="Assigned Vehicle"
            id="emp-vehicle"
            value={user?.vehicle || 'Assigned by Officer'}
            onChange={() => {}}
            disabled
          />
          <FormInput
            label="Phone Number"
            id="emp-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Save Profile'}
          </Button>
        </form>
      </div>
    </EmployeeShell>
  );
}

export default EmployeeProfile;
