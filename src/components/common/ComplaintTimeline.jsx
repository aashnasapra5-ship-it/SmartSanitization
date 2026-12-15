import { formatDate } from '../../utils/helpers';

function ComplaintTimeline({ complaint }) {
  if (!complaint) return null;

  const steps = [
    {
      key: 'Pending',
      title: 'Complaint Submitted',
      timestamp: complaint.createdAt,
      detail: 'Garbage complaint logged into the municipal queue.',
    },
    {
      key: 'Assigned',
      title: 'Worker & Vehicle Assigned',
      timestamp: complaint.assignedAt,
      detail: complaint.assignedEmployee
        ? `Assigned to ${complaint.assignedEmployee}${complaint.vehicle ? ` (${complaint.vehicle})` : ''}.`
        : 'Waiting for municipal officer assignment.',
    },
    {
      key: 'In Progress',
      title: 'Cleanup In Progress',
      timestamp: complaint.inProgressAt,
      detail:
        complaint.status === 'Rejected' || complaint.rejectionReason
          ? `Returned for follow-up cleanup${complaint.rejectionReason ? `: ${complaint.rejectionReason}` : '.'}`
          : 'Sanitation employee started on-site collection.',
    },
    {
      key: 'Awaiting Verification',
      title: 'Completion Proof Submitted',
      timestamp: complaint.submittedForVerificationAt,
      detail: 'After-cleaning photograph submitted for municipal review.',
    },
    {
      key: 'Resolved',
      title: 'Verified & Resolved',
      timestamp: complaint.resolvedAt,
      detail: 'Municipal officer approved cleanup completion.',
    },
  ];

  const order = ['Pending', 'Assigned', 'In Progress', 'Awaiting Verification', 'Resolved'];
  const effectiveStatus = complaint.status === 'Rejected' ? 'In Progress' : complaint.status;
  const currentIdx = Math.max(0, order.indexOf(effectiveStatus));

  return (
    <div className="timeline-list" aria-label="Complaint progress timeline">
      {steps.map((step, idx) => {
        const isCompleted = idx < currentIdx || (complaint.status === 'Resolved' && idx === currentIdx);
        const isCurrent = idx === currentIdx && complaint.status !== 'Resolved';

        return (
          <div
            key={step.key}
            className={`timeline-item ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
          >
            <span className="timeline-marker" aria-hidden="true">
              {isCompleted ? '✓' : idx + 1}
            </span>
            <div className="timeline-content">
              <h4>{step.title}</h4>
              <p>{step.detail}</p>
              {step.timestamp && (
                <p style={{ fontWeight: 600, color: 'var(--charcoal)', marginTop: '2px' }}>
                  {formatDate(step.timestamp)}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default ComplaintTimeline;
