import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useComplaints } from '../../context/ComplaintContext';
import { useAppSelector } from '../../store/hooks';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { formatDate } from '../../utils/helpers';
import CitizenShell from './CitizenShell';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import LoadingState from '../../components/common/LoadingState';
import ErrorBanner from '../../components/common/ErrorBanner';
import EmptyState from '../../components/common/EmptyState';

const STATUS_FILTERS = [
  'All',
  'Pending',
  'Assigned',
  'In Progress',
  'Awaiting Verification',
  'Resolved',
];

function CitizenDashboard() {
  const user = useAppSelector(selectCurrentUser);
  const { complaints, isLoading, error, loadComplaints } = useComplaints();
  const [filter, setFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const myComplaints = useMemo(
    () => complaints.filter((c) => c.citizenId && c.citizenId === user?.id),
    [complaints, user?.id]
  );

  const query = (appliedSearch || searchInput).trim().toLowerCase();

  const filteredComplaints = useMemo(
    () =>
      myComplaints.filter((c) => {
        const matchesStatus = filter === 'All' || c.status === filter;
        const matchesQuery =
          !query ||
          c.id.toLowerCase().includes(query) ||
          c.location.toLowerCase().includes(query) ||
          c.city.toLowerCase().includes(query) ||
          c.garbageType.toLowerCase().includes(query);
        return matchesStatus && matchesQuery;
      }),
    [myComplaints, filter, query]
  );

  const pending = myComplaints.filter((c) => c.status === 'Pending').length;
  const active = myComplaints.filter(
    (c) =>
      c.status === 'Assigned' ||
      c.status === 'In Progress' ||
      c.status === 'Awaiting Verification'
  ).length;
  const resolved = myComplaints.filter((c) => c.status === 'Resolved').length;

  return (
    <CitizenShell>
      <div className="dashboard-header">
        <div>
          <h1>Welcome, {user?.fullName || 'Citizen'}</h1>
          <p>Track your personal garbage complaints and verified cleanup progress.</p>
        </div>
        <Link to="/citizen/report" className="btn btn-primary">
          + Report New Garbage
        </Link>
      </div>

      <ErrorBanner message={error} onRetry={loadComplaints} />

      <div className="grid-4">
        <StatCard
          label="My Complaints"
          value={isLoading ? '...' : myComplaints.length}
          hint="Private to your account"
        />
        <StatCard
          label="Pending Review"
          value={isLoading ? '...' : pending}
          hint="Awaiting assignment"
          accent="accent-warning"
        />
        <StatCard
          label="In Progress"
          value={isLoading ? '...' : active}
          hint="Assigned or under cleanup"
          accent="accent-info"
        />
        <StatCard
          label="Resolved"
          value={isLoading ? '...' : resolved}
          hint="Verified cleaned"
          accent="accent-emerald"
        />
      </div>

      <div className="toolbar-card">
        <div className="filter-pills">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              className={`btn btn-sm ${filter === status ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>

        <SearchBar
          value={searchInput}
          onChange={(val) => {
            setSearchInput(val);
            setAppliedSearch(val);
          }}
          onSubmit={(val) => setAppliedSearch(val)}
          onClear={() => {
            setSearchInput('');
            setAppliedSearch('');
          }}
          placeholder="Search ID, locality, waste type..."
          ariaLabel="Search your complaints"
        />
      </div>

      {isLoading ? (
        <LoadingState message="Loading your complaints..." />
      ) : filteredComplaints.length === 0 ? (
        <EmptyState
          title="No matching complaints"
          message={
            myComplaints.length === 0
              ? 'You have not submitted any garbage complaints yet.'
              : 'Try clearing your search or status filter.'
          }
          action={
            <Link to="/citizen/report" className="btn btn-primary btn-sm">
              Report Garbage Issue
            </Link>
          }
        />
      ) : (
        <>
          <div className="desktop-only-table table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Complaint ID</th>
                  <th>Category</th>
                  <th>Locality &amp; City</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredComplaints.slice(0, 5).map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.id}</strong>
                    </td>
                    <td>{item.garbageType}</td>
                    <td>
                      <div>{item.location}</div>
                      <small style={{ color: 'var(--text-muted)' }}>{item.city}</small>
                    </td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>
                      <Link
                        to={`/citizen/complaints/${item.id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        View Details →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-card-list">
            {filteredComplaints.slice(0, 5).map((item) => (
              <article key={item.id} className="complaint-mobile-card">
                <div className="complaint-mobile-card-head">
                  <div>
                    <strong>{item.id}</strong>
                    <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                      {item.garbageType}
                    </div>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
                <div className="complaint-mobile-meta">
                  <span>
                    {item.location}, {item.city}
                  </span>
                  <span>{formatDate(item.createdAt)}</span>
                </div>
                <Link
                  to={`/citizen/complaints/${item.id}`}
                  className="btn btn-secondary btn-sm"
                >
                  View Progress &amp; Photos →
                </Link>
              </article>
            ))}
          </div>

          {filteredComplaints.length > 5 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Link to="/citizen/complaints" className="btn btn-secondary btn-sm">
                View All {filteredComplaints.length} Complaints →
              </Link>
            </div>
          )}
        </>
      )}
    </CitizenShell>
  );
}

export default CitizenDashboard;
