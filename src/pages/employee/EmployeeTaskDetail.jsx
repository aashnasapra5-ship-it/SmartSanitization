import { useState, useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAppSelector } from '../../store/hooks';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { useComplaints } from '../../context/ComplaintContext';
import { formatDate } from '../../utils/helpers';
import EmployeeShell from './EmployeeShell';
import StatusBadge from '../../components/common/StatusBadge';
import ImageUploader from '../../components/ImageUploader';
import FormTextarea from '../../components/common/FormTextarea';
import FormError from '../../components/common/FormError';
import Button from '../../components/Button';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';

function TaskLocationMap({ coordinates, label }) {
  const mapElRef = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!coordinates?.lat || !coordinates?.lng || !mapElRef.current) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(mapElRef.current, {
      center: [coordinates.lat, coordinates.lng],
      zoom: 15,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const icon = L.divIcon({
      className: 'user-pin-marker',
      html: `<div style="font-size: 26px; transform: translate(-12px, -26px);">📍</div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 26],
    });

    L.marker([coordinates.lat, coordinates.lng], { icon })
      .addTo(map)
      .bindPopup(label || 'Cleanup Location')
      .openPopup();

    mapRef.current = map;
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
    };
  }, [coordinates?.lat, coordinates?.lng, label]);

  if (!coordinates?.lat || !coordinates?.lng) {
    return (
      <div style={{ padding: '16px', backgroundColor: 'var(--light)', borderRadius: 'var(--radius-sm)', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
        GPS coordinates were not provided for this report. Use the street address and landmarks.
      </div>
    );
  }

  return (
    <div
      ref={mapElRef}
      style={{
        width: '100%',
        height: '240px',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border)',
      }}
    />
  );
}

function EmployeeTaskDetail() {
  const { id } = useParams();
  const user = useAppSelector(selectCurrentUser);
  const { getComplaintById, updateComplaint, isLoading } = useComplaints();

  const task = getComplaintById(id);
  const isAssignedToMe =
    task &&
    (task.assignedEmployeeId === user?.id ||
      (task.assignedEmployee &&
        user?.fullName &&
        task.assignedEmployee.toLowerCase() === user.fullName.toLowerCase()));

  const [afterImage, setAfterImage] = useState(null);
  const [completionNote, setCompletionNote] = useState('');
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (task) {
      setAfterImage(task.afterImage || null);
      setCompletionNote(task.completionNote || '');
    }
  }, [task?.id]);

  const handleStartTask = async () => {
    if (!task) return;
    setIsUpdating(true);
    setFormError('');
    setFeedback('');
    try {
      await updateComplaint(task.id, { status: 'In Progress' });
      setFeedback('Task marked as In Progress. You can upload the after-cleaning photo once finished.');
    } catch (err) {
      setFormError(err.message || 'Unable to update task status.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSubmitCompletion = async (e) => {
    e.preventDefault();
    if (!task) return;

    if (!afterImage) {
      setFormError('Please upload an after-cleaning photograph before submitting for verification.');
      return;
    }

    setIsUpdating(true);
    setFormError('');
    setFeedback('');
    try {
      await updateComplaint(task.id, {
        status: 'Awaiting Verification',
        afterImage,
        completionNote: completionNote.trim() || null,
        rejectionReason: null,
      });
      setFeedback('Completion evidence uploaded and sent to the municipal officer for verification.');
    } catch (err) {
      setFormError(err.message || 'Failed to submit completion proof.');
    } finally {
      setIsUpdating(false);
    }
  };

  const mapsDirectionUrl = task?.coordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${task.coordinates.lat},${task.coordinates.lng}`
    : task
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${task.address || ''} ${task.location} ${task.city}`
      )}`
    : '#';

  return (
    <EmployeeShell>
      <div className="dashboard-header">
        <div>
          <Link
            to="/employee/tasks"
            style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--primary)', textDecoration: 'none' }}
          >
            ← Back to My Tasks
          </Link>
          <h1 style={{ marginTop: '6px' }}>Field Task Execution</h1>
        </div>
        {isAssignedToMe && <StatusBadge status={task.status} />}
      </div>

      {isLoading ? (
        <LoadingState message="Loading task details..." />
      ) : !isAssignedToMe ? (
        <EmptyState
          title="Task Unavailable"
          message="This task either does not exist or is not assigned to your employee account."
          action={
            <Link to="/employee/dashboard" className="btn btn-primary btn-sm">
              Return to Employee Dashboard
            </Link>
          }
        />
      ) : (
        <>
          {feedback && <div className="notice-banner success">{feedback}</div>}
          {formError && (
            <div className="notice-banner error">
              <FormError message={formError} />
            </div>
          )}
          {task.rejectionReason && (
            <div className="notice-banner warning">
              <div>
                <strong>Returned by Municipal Officer:</strong> {task.rejectionReason}
              </div>
            </div>
          )}

          <div className="grid-2" style={{ alignItems: 'start' }}>
            {/* Complaint Info & Map */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                  ASSIGNED COMPLAINT
                </span>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>{task.id}</h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Assigned on {formatDate(task.assignedAt || task.createdAt)} · Vehicle:{' '}
                  <strong>{task.vehicle || 'N/A'}</strong>
                </p>
              </div>

              <div className="grid-2">
                <div>
                  <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>CATEGORY</strong>
                  <p style={{ fontWeight: 600 }}>{task.garbageType}</p>
                </div>
                <div>
                  <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>LOCALITY</strong>
                  <p style={{ fontWeight: 600 }}>
                    {task.location}, {task.city}
                  </p>
                </div>
              </div>

              {task.address && (
                <div>
                  <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    EXACT ADDRESS / INSTRUCTIONS
                  </strong>
                  <p>{task.address}</p>
                </div>
              )}

              <div>
                <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  SITE DESCRIPTION
                </strong>
                <p style={{ marginTop: '4px' }}>{task.description}</p>
              </div>

              {task.image && (
                <div>
                  <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                    ORIGINAL GARBAGE PHOTOGRAPH
                  </strong>
                  <img
                    src={task.image}
                    alt="Reported garbage before cleanup"
                    style={{ maxHeight: '220px', width: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                  />
                </div>
              )}

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    LOCATION MAP &amp; NAVIGATION
                  </strong>
                  <a
                    href={mapsDirectionUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    Open Directions ↗
                  </a>
                </div>
                <TaskLocationMap
                  coordinates={task.coordinates}
                  label={`${task.location}, ${task.city}`}
                />
              </div>
            </div>

            {/* Task Execution & After-Cleaning Photo Upload */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                Cleanup Execution &amp; Completion Proof
              </h2>

              {task.status === 'Assigned' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
                    Accept and start this task when you head to the reported location. Once in
                    progress, you can upload the after-cleaning photograph.
                  </p>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={handleStartTask}
                    disabled={isUpdating}
                  >
                    {isUpdating ? 'Updating Status...' : 'Start Cleanup Task'}
                  </Button>
                </div>
              )}

              {(task.status === 'In Progress' || task.status === 'Rejected') && (
                <form onSubmit={handleSubmitCompletion} noValidate>
                  <ImageUploader
                    label="Upload After-Cleaning Photo"
                    inputId="after-cleaning-image"
                    image={afterImage}
                    onImageChange={(imgData) => {
                      setAfterImage(imgData);
                      if (imgData) setFormError('');
                    }}
                    error={!afterImage ? formError : ''}
                    required
                  />

                  <FormTextarea
                    label="Completion Note (Optional)"
                    id="employee-completion-note"
                    rows={3}
                    maxLength={300}
                    placeholder="Add any cleanup details (e.g. waste cleared, area swept, vehicle load completed)..."
                    value={completionNote}
                    onChange={(e) => setCompletionNote(e.target.value)}
                  />

                  <Button
                    type="submit"
                    variant="emerald"
                    size="lg"
                    disabled={isUpdating}
                    style={{ width: '100%' }}
                  >
                    {isUpdating
                      ? 'Submitting Proof...'
                      : 'Submit for Municipal Verification'}
                  </Button>
                </form>
              )}

              {task.status === 'Awaiting Verification' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="notice-banner success">
                    Completion proof submitted on {formatDate(task.submittedForVerificationAt)}.
                    Awaiting municipal officer review.
                  </div>
                  {task.afterImage && (
                    <img
                      src={task.afterImage}
                      alt="Submitted after cleaning proof"
                      style={{ maxHeight: '220px', width: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                    />
                  )}
                </div>
              )}

              {task.status === 'Resolved' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="notice-banner success">
                    Verified and marked Resolved by Municipal Officer on{' '}
                    {formatDate(task.resolvedAt)}.
                  </div>
                  {task.afterImage && (
                    <img
                      src={task.afterImage}
                      alt="Verified after cleaning photo"
                      style={{ maxHeight: '220px', width: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </EmployeeShell>
  );
}

export default EmployeeTaskDetail;
