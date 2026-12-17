import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useComplaints } from '../../context/ComplaintContext';
import { useAppSelector } from '../../store/hooks';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { formatDate, isComplaintInOfficerJurisdiction } from '../../utils/helpers';
import MunicipalShell from './MunicipalShell';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingState from '../../components/common/LoadingState';
import ErrorBanner from '../../components/common/ErrorBanner';
import EmptyState from '../../components/common/EmptyState';

function MunicipalDashboard() {
  const user = useAppSelector(selectCurrentUser);
  const { complaints, isLoading, error, loadComplaints } = useComplaints();

  const areaComplaints = useMemo(
    () => complaints.filter((c) => isComplaintInOfficerJurisdiction(c, user)),
    [complaints, user]
  );

  const total = areaComplaints.length;
  const pending = areaComplaints.filter((c) => c.status === 'Pending').length;
  const assigned = areaComplaints.filter((c) => c.status === 'Assigned').length;
  const inProgress = areaComplaints.filter((c) => c.status === 'In Progress').length;
  const awaitingVerification = areaComplaints.filter(
    (c) => c.status === 'Awaiting Verification'
  ).length;
  const resolved = areaComplaints.filter((c) => c.status === 'Resolved').length;

  const verificationQueue = areaComplaints.filter((c) => c.status === 'Awaiting Verification');
  const pendingQueue = areaComplaints.filter((c) => c.status === 'Pending');

  return (
    <MunicipalShell>
      <div className="dashboard-header">
        <div>
          <h1>Municipal Operations Overview</h1>
          <p>
            Authorized Jurisdiction: <strong>{user?.jurisdiction || user?.assignedCity || 'Assigned Zone'}</strong> — Monitor incoming complaints, dispatch crews, and verify completion evidence.
          </p>
        </div>
        <Link to="/municipal/complaints" className="btn btn-primary">
          Manage All Complaints →
        </Link>
      </div>

      <ErrorBanner message={error} onRetry={loadComplaints} />

      {/* 6 Required Overview Statistics */}
      <div className="grid-3">
        <StatCard
          label="Total Complaints"
          value={isLoading ? '...' : total}
          hint="All municipal records"
        />
        <StatCard
          label="Pending Complaints"
          value={isLoading ? '...' : pending}
          hint="Awaiting employee assignment"
          accent="accent-warning"
        />
        <StatCard
          label="Assigned Complaints"
          value={isLoading ? '...' : assigned}
          hint="Crew dispatched"
          accent="accent-info"
        />
        <StatCard
          label="In-Progress Complaints"
          value={isLoading ? '...' : inProgress}
          hint="Active field cleanup"
          accent="accent-info"
        />
        <StatCard
          label="Awaiting Verification"
          value={isLoading ? '...' : awaitingVerification}
          hint="Completion proof ready"
          accent="accent-warning"
        />
        <StatCard
          label="Resolved Complaints"
          value={isLoading ? '...' : resolved}
          hint="Verified cleaned"
          accent="accent-emerald"
        />
      </div>

      {isLoading ? (
        <LoadingState message="Loading municipal queues..." />
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          {/* Completion Verification Queue */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                Awaiting Verification ({verificationQueue.length})
              </h2>
              <Link to="/municipal/complaints" style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary)' }}>
                View All →
              </Link>
            </div>

            {verificationQueue.length === 0 ? (
              <EmptyState
                title="No pending verifications"
                message="Completed employee cleanups awaiting officer approval will appear here."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {verificationQueue.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: '14px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong>{item.id}</strong> — {item.garbageType}
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        {item.location}, {item.city} · Worker: {item.assignedEmployee || 'N/A'}
                      </div>
                    </div>
                    <Link
                      to={`/municipal/complaints/${item.id}`}
                      className="btn btn-primary btn-sm"
                    >
                      Verify Proof →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pending Assignment Queue */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                Pending Assignment ({pendingQueue.length})
              </h2>
              <Link to="/municipal/employees" style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary)' }}>
                Staff Availability →
              </Link>
            </div>

            {pendingQueue.length === 0 ? (
              <EmptyState
                title="All incoming complaints assigned"
                message="No unassigned complaints are waiting in the queue."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {pendingQueue.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: '14px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <strong>{item.id}</strong>
                        <StatusBadge status={item.status} />
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        {item.garbageType} · {item.location}, {item.city} ·{' '}
                        {formatDate(item.createdAt)}
                      </div>
                    </div>
                    <Link
                      to={`/municipal/complaints/${item.id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Assign Crew →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </MunicipalShell>
  );
}

export default MunicipalDashboard;
