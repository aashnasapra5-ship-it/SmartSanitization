import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useComplaints } from '../context/ComplaintContext';
import { formatDate, getStatusClass } from '../utils/helpers';
import FormInput from '../components/common/FormInput';
import Button from '../components/Button';
import LoadingState from '../components/common/LoadingState';
import ErrorBanner from '../components/common/ErrorBanner';

const PUBLIC_STATUS_STEPS = [
  'Pending',
  'Assigned',
  'In Progress',
  'Awaiting Verification',
  'Resolved',
];

function TrackComplaint() {
  const [searchParams] = useSearchParams();
  const { getComplaintById, complaints, isLoading, error: loadError, loadComplaints } =
    useComplaints();

  const [searchId, setSearchId] = useState('');
  const [complaint, setComplaint] = useState(null);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const urlId = searchParams.get('id');
    if (urlId) {
      setSearchId(urlId);
      const found = getComplaintById(urlId);
      setComplaint(found);
      setSearched(true);
    }
  }, [searchParams, getComplaintById]);

  useEffect(() => {
    if (searched && searchId) {
      const refreshed = getComplaintById(searchId);
      setComplaint(refreshed);
    }
  }, [complaints, searched, searchId, getComplaintById]);

  function handleSearch(e) {
    e.preventDefault();
    const cleanId = searchId.trim().toUpperCase();

    if (!cleanId) {
      setError('Please enter a valid Complaint ID (e.g. SS-20240820-AB12).');
      setComplaint(null);
      setSearched(false);
      return;
    }

    setError('');
    const found = getComplaintById(cleanId);
    setComplaint(found);
    setSearched(true);
  }

  const effectiveStatus =
    complaint?.status === 'Rejected' ? 'In Progress' : complaint?.status;
  const currentStepIndex = complaint
    ? Math.max(0, PUBLIC_STATUS_STEPS.indexOf(effectiveStatus))
    : 0;

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <h1>Track Complaint Status</h1>
          <p>
            Enter your exact Complaint Tracking ID to view public resolution progress. Personal
            reporter details and private photos are protected.
          </p>
        </div>

        <section style={{ maxWidth: '640px', marginBottom: '24px' }}>
          <ErrorBanner message={loadError} onRetry={loadComplaints} />
        </section>

        <section style={{ maxWidth: '640px', marginBottom: '32px' }}>
          <form onSubmit={handleSearch} className="card track-search-form">
            <div className="track-search-field">
              <FormInput
                label="Complaint Tracking ID"
                id="search-complaint-id"
                name="searchId"
                placeholder="Enter exact ID (e.g. SS-20240820-AB12)"
                value={searchId}
                onChange={(e) => {
                  setSearchId(e.target.value);
                  if (error) setError('');
                }}
                error={error}
              />
            </div>
            <Button variant="primary" type="submit">
              Check Status
            </Button>
          </form>
        </section>

        {searched && (
          <section style={{ maxWidth: '780px' }}>
            {isLoading ? (
              <LoadingState message="Searching complaint records..." />
            ) : complaint ? (
              <div className="card" style={{ borderTop: '4px solid var(--primary)', padding: '28px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '20px',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                      PUBLIC STATUS RECORD
                    </span>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--dark)' }}>
                      {complaint.id}
                    </h2>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      Submitted on {formatDate(complaint.createdAt)}
                    </p>
                  </div>
                  <span className={`status-badge ${getStatusClass(complaint.status)}`}>
                    {complaint.status}
                  </span>
                </div>

                {/* Progress Stepper */}
                <div
                  style={{
                    margin: '20px 0 28px',
                    padding: '16px',
                    backgroundColor: 'var(--light)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    {PUBLIC_STATUS_STEPS.map((step, idx) => {
                      const isCompleted = idx <= currentStepIndex;
                      const isCurrent = idx === currentStepIndex;
                      return (
                        <div key={step} style={{ textAlign: 'center', flex: '1 1 90px' }}>
                          <div
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              backgroundColor: isCompleted ? 'var(--primary)' : '#cbd5e1',
                              color: '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              margin: '0 auto 6px',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                            }}
                          >
                            {isCompleted ? '✓' : idx + 1}
                          </div>
                          <span
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: isCurrent ? 700 : 500,
                              color: isCompleted ? 'var(--dark)' : 'var(--text-muted)',
                            }}
                          >
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid-2" style={{ marginBottom: '20px' }}>
                  <div>
                    <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      GARBAGE CATEGORY
                    </strong>
                    <p style={{ fontSize: '1rem', fontWeight: 600 }}>{complaint.garbageType}</p>
                  </div>
                  <div>
                    <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      MUNICIPAL ZONE / LOCALITY
                    </strong>
                    <p style={{ fontSize: '1rem', fontWeight: 600 }}>
                      {complaint.location}, {complaint.city}
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: 'var(--light)',
                    padding: '16px',
                    borderRadius: 'var(--radius-sm)',
                    borderLeft: '4px solid var(--secondary)',
                  }}
                >
                  <h3 style={{ fontSize: '0.98rem', marginBottom: '6px', color: 'var(--dark)' }}>
                    Municipal Progress Summary
                  </h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    {complaint.status === 'Pending' &&
                      'Your report is queued for municipal officer review and crew assignment.'}
                    {complaint.status === 'Assigned' &&
                      'A sanitation crew and collection vehicle have been assigned to this zone.'}
                    {complaint.status === 'In Progress' &&
                      'Field cleanup is currently in progress at the reported locality.'}
                    {complaint.status === 'Awaiting Verification' &&
                      'Cleanup work has been submitted and is awaiting municipal officer verification.'}
                    {complaint.status === 'Resolved' &&
                      `Cleanup verified and resolved${
                        complaint.resolvedAt ? ` on ${formatDate(complaint.resolvedAt)}` : ''
                      }.`}
                    {complaint.status === 'Rejected' &&
                      'Submitted completion proof was returned for follow-up cleanup.'}
                  </p>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                    Sign in to your Citizen Account to inspect full complaint details and cleanup
                    photographs.
                  </p>
                </div>
              </div>
            ) : (
              <div className="card" style={{ textAlign: 'center', padding: '40px 24px' }}>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 700 }}>No Complaint Found</h2>
                <p style={{ color: 'var(--text-muted)', maxWidth: '440px', margin: '8px auto 20px' }}>
                  No complaint record matched ID &ldquo;<strong>{searchId}</strong>&rdquo;. Please
                  check your tracking ID and try again.
                </p>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Link to="/citizen/report" className="btn btn-primary">
                    Report Garbage
                  </Link>
                  <Link to="/login/citizen" className="btn btn-secondary">
                    Citizen Sign In
                  </Link>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

export default TrackComplaint;
