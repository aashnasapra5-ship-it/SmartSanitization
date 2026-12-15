import { Link, useParams } from 'react-router-dom';
import { useComplaints } from '../../context/ComplaintContext';
import { useAppSelector } from '../../store/hooks';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { formatDate } from '../../utils/helpers';
import CitizenShell from './CitizenShell';
import StatusBadge from '../../components/common/StatusBadge';
import ComplaintTimeline from '../../components/common/ComplaintTimeline';
import EmptyState from '../../components/common/EmptyState';
import LoadingState from '../../components/common/LoadingState';

function CitizenComplaintDetail() {
  const { id } = useParams();
  const user = useAppSelector(selectCurrentUser);
  const { getComplaintById, isLoading } = useComplaints();

  const complaint = getComplaintById(id);
  const isOwner = complaint && complaint.citizenId === user?.id;

  return (
    <CitizenShell>
      <div className="dashboard-header">
        <div>
          <Link
            to="/citizen/complaints"
            style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--primary)', textDecoration: 'none' }}
          >
            ← Back to My Complaints
          </Link>
          <h1 style={{ marginTop: '6px' }}>Complaint Details</h1>
        </div>
        {isOwner && <StatusBadge status={complaint.status} />}
      </div>

      {isLoading ? (
        <LoadingState message="Loading complaint details..." />
      ) : !isOwner ? (
        <EmptyState
          title="Complaint Record Unavailable"
          message="This complaint either does not exist or belongs to another citizen account."
          action={
            <Link to="/citizen/dashboard" className="btn btn-primary btn-sm">
              Return to My Dashboard
            </Link>
          }
        />
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                COMPLAINT ID
              </span>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--dark)' }}>
                {complaint.id}
              </h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                Reported on {formatDate(complaint.createdAt)}
              </p>
            </div>

            <div className="grid-2">
              <div>
                <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>CATEGORY</strong>
                <p style={{ fontWeight: 600 }}>{complaint.garbageType}</p>
              </div>
              <div>
                <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>LOCATION</strong>
                <p style={{ fontWeight: 600 }}>
                  {complaint.location}, {complaint.city}
                </p>
              </div>
            </div>

            {complaint.address && (
              <div>
                <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  ADDRESS / LANDMARK
                </strong>
                <p>{complaint.address}</p>
              </div>
            )}

            <div>
              <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>DESCRIPTION</strong>
              <p style={{ marginTop: '4px', color: 'var(--text-main)' }}>{complaint.description}</p>
            </div>

            {complaint.assignedEmployee && (
              <div
                style={{
                  backgroundColor: 'var(--light)',
                  padding: '14px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <strong style={{ fontSize: '0.82rem', color: 'var(--primary)' }}>
                  ASSIGNED SANITATION TEAM
                </strong>
                <p style={{ marginTop: '4px', fontSize: '0.92rem' }}>
                  <strong>Employee:</strong> {complaint.assignedEmployee}
                </p>
                {complaint.vehicle && (
                  <p style={{ fontSize: '0.92rem' }}>
                    <strong>Vehicle:</strong> {complaint.vehicle}
                  </p>
                )}
              </div>
            )}

            {complaint.status === 'Resolved' && (
              <div className="notice-banner success">
                <div>
                  <strong>Resolved:</strong> Verified cleaned on{' '}
                  {formatDate(complaint.resolvedAt || complaint.updatedAt)}.
                  {complaint.completionNote && (
                    <div style={{ marginTop: '4px', fontSize: '0.88rem' }}>
                      Note: {complaint.completionNote}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="grid-2">
              <div>
                <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                  BEFORE PHOTO (REPORTED)
                </strong>
                {complaint.image ? (
                  <img
                    src={complaint.image}
                    alt="Reported garbage site"
                    style={{ maxHeight: '220px', width: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                  />
                ) : (
                  <div style={{ padding: '20px', backgroundColor: 'var(--light)', borderRadius: 'var(--radius-sm)', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    No photo attached
                  </div>
                )}
              </div>

              <div>
                <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                  AFTER-CLEANING PHOTO
                </strong>
                {complaint.afterImage ? (
                  <img
                    src={complaint.afterImage}
                    alt="After cleaning verification"
                    style={{ maxHeight: '220px', width: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                  />
                ) : (
                  <div style={{ padding: '20px', backgroundColor: 'var(--light)', borderRadius: 'var(--radius-sm)', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Pending cleanup completion photo
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '16px' }}>
              Complaint Progress
            </h3>
            <ComplaintTimeline complaint={complaint} />
          </div>
        </div>
      )}
    </CitizenShell>
  );
}

export default CitizenComplaintDetail;
