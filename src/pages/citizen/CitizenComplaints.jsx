import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useComplaints } from '../../context/ComplaintContext';
import { useAppSelector } from '../../store/hooks';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { formatDate } from '../../utils/helpers';
import CitizenShell from './CitizenShell';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import Pagination from '../../components/common/Pagination';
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

const PAGE_SIZE = 6;

function CitizenComplaints() {
  const user = useAppSelector(selectCurrentUser);
  const { complaints, isLoading, error, loadComplaints } = useComplaints();
  const [filter, setFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);

  const myComplaints = useMemo(
    () => complaints.filter((c) => c.citizenId && c.citizenId === user?.id),
    [complaints, user?.id]
  );

  const query = (appliedSearch || searchInput).trim().toLowerCase();

  const filteredComplaints = useMemo(
    () =>
      myComplaints
        .filter((c) => {
          const matchesStatus = filter === 'All' || c.status === filter;
          const matchesQuery =
            !query ||
            c.id.toLowerCase().includes(query) ||
            c.location.toLowerCase().includes(query) ||
            c.city.toLowerCase().includes(query) ||
            c.garbageType.toLowerCase().includes(query);
          return matchesStatus && matchesQuery;
        })
        .sort((a, b) => {
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return sortBy === 'newest' ? dateB - dateA : dateA - dateB;
        }),
    [myComplaints, filter, query, sortBy]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredComplaints.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedComplaints = filteredComplaints.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <CitizenShell>
      <div className="dashboard-header">
        <div>
          <h1>My Complaints</h1>
          <p>Complete history of garbage reports submitted from your account.</p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="form-select"
            style={{ width: 'auto', minHeight: '38px', padding: '6px 12px' }}
            aria-label="Sort my complaints"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
          <Link to="/citizen/report" className="btn btn-primary btn-sm">
            + Report Garbage
          </Link>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={loadComplaints} />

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
          ariaLabel="Search my complaints"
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
              : 'Try resetting your search or status filter.'
          }
          action={
            myComplaints.length > 0 ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setFilter('All');
                  setSearchInput('');
                  setAppliedSearch('');
                }}
              >
                Reset Filters
              </button>
            ) : (
              <Link to="/citizen/report" className="btn btn-primary btn-sm">
                Report Garbage Issue
              </Link>
            )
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
                {pagedComplaints.map((item) => (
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
            {pagedComplaints.map((item) => (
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

          <Pagination
            currentPage={safePage}
            totalItems={filteredComplaints.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
            itemLabel="complaints"
          />
        </>
      )}
    </CitizenShell>
  );
}

export default CitizenComplaints;
