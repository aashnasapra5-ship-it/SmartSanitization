import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useComplaints } from '../../context/ComplaintContext';
import { useAppSelector } from '../../store/hooks';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { mockEmployees } from '../../data/mockData';
import { formatDate, isComplaintInOfficerJurisdiction } from '../../utils/helpers';
import MunicipalShell from './MunicipalShell';
import StatusBadge from '../../components/common/StatusBadge';
import FormTextarea from '../../components/common/FormTextarea';
import FormError from '../../components/common/FormError';
import Button from '../../components/Button';
import Modal from '../../components/common/Modal';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';

const COLLECTION_VEHICLES = [
  'KA-01-TK-9876',
  'KA-02-TK-1122',
  'KA-03-TK-3344',
  'KA-04-TK-5566',
  'KA-05-TK-7788',
];

function MunicipalComplaintDetail() {
  const { id } = useParams();
  const user = useAppSelector(selectCurrentUser);
  const { getComplaintById, updateComplaint, isLoading } = useComplaints();
  const complaint = getComplaintById(id);
  const isAuthorizedForArea = complaint && isComplaintInOfficerJurisdiction(complaint, user);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [actionError, setActionError] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState(null);

  useEffect(() => {
    if (complaint) {
      setSelectedEmployeeId(complaint.assignedEmployeeId || '');
      setSelectedVehicle(complaint.vehicle || '');
    }
  }, [complaint]);

  const handleEmployeeSelect = (empId) => {
    setSelectedEmployeeId(empId);
    const emp = mockEmployees.find((e) => e.id === empId);
    if (emp) {
      setSelectedVehicle(emp.vehicle);
    }
  };

  const handleAssignTask = async (e) => {
    e.preventDefault();
    if (!complaint) return;

    if (!selectedEmployeeId) {
      setActionError('Please select a sanitation employee to assign.');
      return;
    }
    if (!selectedVehicle) {
      setActionError('Please select a collection vehicle.');
      return;
    }

    const emp = mockEmployees.find((item) => item.id === selectedEmployeeId);
    if (!emp) {
      setActionError('Selected employee record not found.');
      return;
    }

    setIsSaving(true);
    setActionError('');
    setFeedback('');
    try {
      await updateComplaint(complaint.id, {
        status: 'Assigned',
        assignedEmployeeId: emp.id,
        assignedEmployee: emp.name,
        vehicle: selectedVehicle,
      });
      setFeedback(`Complaint ${complaint.id} assigned to ${emp.name} (${selectedVehicle}).`);
    } catch (err) {
      setActionError(err.message || 'Failed to assign employee.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleApproveCompletion = async () => {
    if (!complaint) return;
    setIsSaving(true);
    setActionError('');
    setFeedback('');
    try {
      await updateComplaint(complaint.id, {
        status: 'Resolved',
        rejectionReason: null,
      });
      setFeedback(`Complaint ${complaint.id} has been verified and marked Resolved.`);
      setShowRejectBox(false);
    } catch (err) {
      setActionError(err.message || 'Failed to verify completion.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRejectCompletion = async (e) => {
    e.preventDefault();
    if (!complaint) return;
    if (rejectionReason.trim().length < 5) {
      setActionError('Please provide a clear rejection reason (at least 5 characters).');
      return;
    }

    setIsSaving(true);
    setActionError('');
    setFeedback('');
    try {
      await updateComplaint(complaint.id, {
        status: 'In Progress',
        rejectionReason: rejectionReason.trim(),
      });
      setFeedback(
        `Completion proof rejected. Task returned to In Progress for ${complaint.assignedEmployee || 'employee'}.`
      );
      setShowRejectBox(false);
      setRejectionReason('');
    } catch (err) {
      setActionError(err.message || 'Failed to reject completion proof.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <MunicipalShell>
      <div className="dashboard-header">
        <div>
          <Link
            to="/municipal/complaints"
            style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--primary)', textDecoration: 'none' }}
          >
            ← Back to Complaint Management
          </Link>
          <h1 style={{ marginTop: '6px' }}>Complaint Inspection &amp; Dispatch</h1>
        </div>
        {isAuthorizedForArea && <StatusBadge status={complaint.status} />}
      </div>

      {isLoading ? (
        <LoadingState message="Loading complaint record..." />
      ) : !complaint ? (
        <EmptyState
          title="Complaint Not Found"
          message={`No record found for ID "${id}".`}
          action={
            <Link to="/municipal/complaints" className="btn btn-primary btn-sm">
              Return to Complaints
            </Link>
          }
        />
      ) : !isAuthorizedForArea ? (
        <EmptyState
          title="Outside Authorized Area"
          message={`Complaint ${complaint.id} (${complaint.location}, ${complaint.city}) is outside your authorized jurisdiction (${user?.jurisdiction || user?.assignedCity || 'Assigned Zone'}).`}
          action={
            <Link to="/municipal/complaints" className="btn btn-primary btn-sm">
              Return to My Area Complaints
            </Link>
          }
        />
      ) : (
        <>
          {feedback && <div className="notice-banner success">{feedback}</div>}
          {actionError && (
            <div className="notice-banner error">
              <FormError message={actionError} />
            </div>
          )}
          {complaint.rejectionReason && complaint.status === 'In Progress' && (
            <div className="notice-banner warning">
              <div>
                <strong>Previously Rejected:</strong> {complaint.rejectionReason}
              </div>
            </div>
          )}

          <div className="grid-2" style={{ alignItems: 'start' }}>
            {/* Left Column: Details & Photos */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                    COMPLAINT RECORD
                  </span>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>{complaint.id}</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Reported on {formatDate(complaint.createdAt)}
                    {complaint.citizenName ? ` by ${complaint.citizenName}` : ''}
                  </p>
                </div>

                <div className="grid-2">
                  <div>
                    <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>CATEGORY</strong>
                    <p style={{ fontWeight: 600 }}>{complaint.garbageType}</p>
                  </div>
                  <div>
                    <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>PRIORITY</strong>
                    <p style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                      {complaint.priority || 'medium'}
                    </p>
                  </div>
                </div>

                <div>
                  <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>LOCATION</strong>
                  <p style={{ fontWeight: 600 }}>
                    {complaint.location}, {complaint.city}
                  </p>
                  {complaint.address && <p style={{ fontSize: '0.9rem' }}>{complaint.address}</p>}
                  {complaint.coordinates && (
                    <div style={{ marginTop: '6px', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <code style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        GPS: {complaint.coordinates.lat}, {complaint.coordinates.lng}
                      </code>
                      <a
                        href={`https://www.google.com/maps?q=${complaint.coordinates.lat},${complaint.coordinates.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        Open Location Map ↗
                      </a>
                    </div>
                  )}
                </div>

                <div>
                  <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>DESCRIPTION</strong>
                  <p style={{ marginTop: '4px' }}>{complaint.description}</p>
                </div>

                <div className="grid-2">
                  <div>
                    <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                      REPORTED GARBAGE PHOTO
                    </strong>
                    {complaint.image ? (
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto({ title: 'Reported Garbage Photo', src: complaint.image })}
                        style={{ padding: 0, border: 'none', background: 'none', width: '100%', cursor: 'zoom-in' }}
                        aria-label="Inspect full-size reported garbage photo"
                      >
                        <img
                          src={complaint.image}
                          alt="Reported garbage"
                          style={{ maxHeight: '200px', width: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                        />
                      </button>
                    ) : (
                      <div style={{ padding: '18px', backgroundColor: 'var(--light)', borderRadius: 'var(--radius-sm)', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        No photo attached
                      </div>
                    )}
                  </div>

                  <div>
                    <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                      AFTER-CLEANING PHOTO
                    </strong>
                    {complaint.afterImage ? (
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto({ title: 'After-Cleaning Photo', src: complaint.afterImage })}
                        style={{ padding: 0, border: 'none', background: 'none', width: '100%', cursor: 'zoom-in' }}
                        aria-label="Inspect full-size after-cleaning photo"
                      >
                        <img
                          src={complaint.afterImage}
                          alt="After cleaning proof"
                          style={{ maxHeight: '200px', width: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                        />
                      </button>
                    ) : (
                      <div style={{ padding: '18px', backgroundColor: 'var(--light)', borderRadius: 'var(--radius-sm)', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        Not uploaded yet
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Assignment & Completion Verification */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Employee & Vehicle Assignment */}
              {complaint.status !== 'Resolved' && (
                <div className="card">
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '12px' }}>
                    Assign Employee &amp; Vehicle
                  </h2>
                  <form onSubmit={handleAssignTask}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="assign-employee">
                        Sanitation Employee
                      </label>
                      <select
                        id="assign-employee"
                        className="form-select"
                        value={selectedEmployeeId}
                        onChange={(e) => handleEmployeeSelect(e.target.value)}
                      >
                        <option value="">-- Select Available Employee --</option>
                        {mockEmployees.map((emp) => {
                          const matchesArea =
                            emp.area.toLowerCase() === (complaint.location || '').toLowerCase();
                          return (
                            <option key={emp.id} value={emp.id}>
                              {emp.name} ({emp.area}) {matchesArea ? '★ Locality Match' : ''} —{' '}
                              {emp.availability}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="assign-vehicle">
                        Collection Vehicle
                      </label>
                      <select
                        id="assign-vehicle"
                        className="form-select"
                        value={selectedVehicle}
                        onChange={(e) => setSelectedVehicle(e.target.value)}
                      >
                        <option value="">-- Select Vehicle --</option>
                        {COLLECTION_VEHICLES.map((veh) => (
                          <option key={veh} value={veh}>
                            {veh}
                          </option>
                        ))}
                      </select>
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      disabled={isSaving || complaint.status === 'Awaiting Verification'}
                    >
                      {isSaving ? 'Assigning...' : 'Assign Task to Employee'}
                    </Button>
                  </form>
                </div>
              )}

              {/* Municipal Completion Verification */}
              <div className="card">
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '10px' }}>
                  Completion Verification
                </h2>

                {complaint.status === 'Awaiting Verification' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      Employee <strong>{complaint.assignedEmployee}</strong> submitted completion
                      evidence on {formatDate(complaint.submittedForVerificationAt)}.
                    </p>
                    {complaint.completionNote && (
                      <div style={{ padding: '12px', backgroundColor: 'var(--light)', borderRadius: 'var(--radius-xs)' }}>
                        <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          EMPLOYEE NOTE:
                        </strong>
                        <p style={{ marginTop: '4px', fontSize: '0.92rem' }}>
                          {complaint.completionNote}
                        </p>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <Button
                        variant="emerald"
                        onClick={handleApproveCompletion}
                        disabled={isSaving}
                      >
                        {isSaving ? 'Processing...' : 'Approve & Mark Resolved'}
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => setShowRejectBox((prev) => !prev)}
                        disabled={isSaving}
                      >
                        Reject &amp; Return
                      </Button>
                    </div>

                    {showRejectBox && (
                      <form onSubmit={handleRejectCompletion} style={{ marginTop: '8px' }}>
                        <FormTextarea
                          label="Rejection Reason"
                          id="rejection-reason"
                          required
                          rows={3}
                          placeholder="Explain why the cleanup proof is unsatisfactory..."
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                        />
                        <Button type="submit" variant="danger" size="sm" disabled={isSaving}>
                          Confirm Rejection (Return to In Progress)
                        </Button>
                      </form>
                    )}
                  </div>
                ) : complaint.status === 'Resolved' ? (
                  <p style={{ fontSize: '0.92rem', color: 'var(--success)', fontWeight: 600 }}>
                    Verified and resolved on {formatDate(complaint.resolvedAt)}.
                  </p>
                ) : (
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Verification controls unlock once the assigned employee uploads an
                    after-cleaning photo and submits the task for verification.
                  </p>
                )}
              </div>
            </div>
          </div>

          <Modal
            isOpen={Boolean(previewPhoto)}
            title={previewPhoto?.title || 'Photo Preview'}
            onClose={() => setPreviewPhoto(null)}
          >
            {previewPhoto && (
              <img
                src={previewPhoto.src}
                alt={previewPhoto.title}
                style={{ width: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: 'var(--radius-xs)' }}
              />
            )}
          </Modal>
        </>
      )}
    </MunicipalShell>
  );
}

export default MunicipalComplaintDetail;
