import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../../store/hooks';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { useComplaints } from '../../context/ComplaintContext';
import { formatDate } from '../../utils/helpers';
import EmployeeShell from './EmployeeShell';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingState from '../../components/common/LoadingState';
import ErrorBanner from '../../components/common/ErrorBanner';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/Button';

function EmployeeDashboard() {
  const user = useAppSelector(selectCurrentUser);
  const { complaints, isLoading, error, loadComplaints, updateComplaint } = useComplaints();
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const myTasks = useMemo(
    () =>
      complaints.filter(
        (c) =>
          c.assignedEmployeeId === user?.id ||
          (c.assignedEmployee &&
            user?.fullName &&
            c.assignedEmployee.toLowerCase() === user.fullName.toLowerCase())
      ),
    [complaints, user?.id, user?.fullName]
  );

  const pendingTasks = myTasks.filter((c) => c.status === 'Assigned').length;
  const inProgressTasks = myTasks.filter(
    (c) => c.status === 'In Progress' || c.status === 'Rejected'
  ).length;
  const completedTasks = myTasks.filter(
    (c) => c.status === 'Awaiting Verification' || c.status === 'Resolved'
  ).length;

  const handleStartTask = async (taskId) => {
    setBusyId(taskId);
    setActionError('');
    try {
      await updateComplaint(taskId, { status: 'In Progress' });
    } catch (err) {
      setActionError(err.message || 'Could not start task.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <EmployeeShell>
      <div className="dashboard-header">
        <div>
          <h1>Sanitation Employee Dashboard</h1>
          <p>
            <strong>{user?.fullName}</strong> · ID: <strong>{user?.id}</strong> · Assigned Area:{' '}
            <strong>{user?.assignedArea || 'Ward Operations'}</strong> · Vehicle:{' '}
            <strong>{user?.vehicle || 'Assigned by Officer'}</strong>
          </p>
        </div>
        <Link to="/employee/tasks" className="btn btn-primary">
          View All My Tasks →
        </Link>
      </div>

      <ErrorBanner message={error || actionError} onRetry={error ? loadComplaints : undefined} />

      <div className="grid-4">
        <StatCard
          label="Total Assigned Tasks"
          value={isLoading ? '...' : myTasks.length}
          hint="Assigned to your account"
        />
        <StatCard
          label="Pending Tasks"
          value={isLoading ? '...' : pendingTasks}
          hint="Ready to start"
          accent="accent-info"
        />
        <StatCard
          label="In-Progress Tasks"
          value={isLoading ? '...' : inProgressTasks}
          hint="Need after-cleaning photo"
          accent="accent-warning"
        />
        <StatCard
          label="Completed Tasks"
          value={isLoading ? '...' : completedTasks}
          hint="Submitted / verified"
          accent="accent-emerald"
        />
      </div>

      {isLoading ? (
        <LoadingState message="Loading your assigned cleanup tasks..." />
      ) : myTasks.length === 0 ? (
        <EmptyState
          title="No Tasks Assigned"
          message="Tasks assigned to you by a municipal officer will appear here."
        />
      ) : (
        <div className="grid-2">
          {myTasks.map((task) => (
            <article key={task.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                <div>
                  <strong style={{ fontSize: '1.05rem', color: 'var(--dark)' }}>{task.id}</strong>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    {task.garbageType}
                  </div>
                </div>
                <StatusBadge status={task.status} />
              </div>

              {task.image && (
                <img
                  src={task.image}
                  alt="Reported garbage location"
                  style={{ maxHeight: '160px', width: '100%', objectFit: 'cover', borderRadius: 'var(--radius-xs)', border: '1px solid var(--border)' }}
                />
              )}

              <p style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>{task.description}</p>

              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div>
                  <strong>Location:</strong> {task.address ? `${task.address}, ` : ''}
                  {task.location}, {task.city}
                </div>
                {task.coordinates && (
                  <div>
                    <strong>GPS:</strong> {task.coordinates.lat}, {task.coordinates.lng}
                  </div>
                )}
                <div>
                  <strong>Vehicle:</strong> {task.vehicle || 'N/A'} ·{' '}
                  <strong>Assigned:</strong> {formatDate(task.assignedAt || task.createdAt)}
                </div>
              </div>

              {task.rejectionReason && (
                <div className="notice-banner warning" style={{ fontSize: '0.84rem', padding: '10px 12px' }}>
                  <div>
                    <strong>Officer Feedback:</strong> {task.rejectionReason}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '6px' }}>
                {task.status === 'Assigned' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleStartTask(task.id)}
                    disabled={busyId === task.id}
                  >
                    {busyId === task.id ? 'Starting...' : 'Start Task'}
                  </Button>
                )}

                {(task.status === 'In Progress' || task.status === 'Rejected') && (
                  <Link to={`/employee/tasks/${task.id}`} className="btn btn-emerald btn-sm">
                    Upload After-Cleaning Photo →
                  </Link>
                )}

                <Link to={`/employee/tasks/${task.id}`} className="btn btn-secondary btn-sm">
                  Task Details &amp; Map
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </EmployeeShell>
  );
}

export default EmployeeDashboard;
