import { getStatusClass } from '../../utils/helpers';

function StatusBadge({ status }) {
  return <span className={`status-badge ${getStatusClass(status)}`}>{status || 'Pending'}</span>;
}

export default StatusBadge;
