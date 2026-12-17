// Formatting and Routing Helpers

/** Format an ISO date string to a readable format */
export function formatDate(isoString) {
  if (!isoString) return 'N/A';
  const date = new Date(isoString);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Map status strings to CSS classes */
export function getStatusClass(status) {
  const map = {
    Pending: 'status-pending',
    Assigned: 'status-assigned',
    'In Progress': 'status-inprogress',
    'Awaiting Verification': 'status-awaiting-verification',
    Resolved: 'status-resolved',
    Rejected: 'status-rejected',
  };
  return map[status] || 'status-pending';
}

/** Return the home dashboard path for a user role */
export function getRoleDashboardPath(role) {
  const map = {
    citizen: '/citizen/dashboard',
    municipal: '/municipal/dashboard',
    employee: '/employee/dashboard',
  };
  return map[role] || '/';
}

/** Check whether a complaint belongs to a municipal officer's authorized city and locality */
export function isComplaintInOfficerJurisdiction(complaint, officer) {
  if (!complaint || !officer) return false;

  const officerCity =
    typeof officer.assignedCity === 'string' ? officer.assignedCity.trim().toLowerCase() : '';
  const complaintCity =
    typeof complaint.city === 'string' ? complaint.city.trim().toLowerCase() : '';
  const complaintLocation =
    typeof complaint.location === 'string' ? complaint.location.trim().toLowerCase() : '';

  const authorizedAreas = Array.isArray(officer.authorizedAreas)
    ? officer.authorizedAreas
        .filter((area) => typeof area === 'string')
        .map((area) => area.trim().toLowerCase())
        .filter(Boolean)
    : [];

  if (!officerCity || !complaintCity || !complaintLocation || authorizedAreas.length === 0) {
    return false;
  }

  return complaintCity === officerCity && authorizedAreas.includes(complaintLocation);
}
