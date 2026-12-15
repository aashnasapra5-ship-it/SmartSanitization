import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useComplaints } from '../../context/ComplaintContext';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectCurrentUser } from '../../store/slices/authSlice';
import {
  selectTableDensity,
  toggleTableDensity as toggleTableDensityAction,
} from '../../store/slices/uiSlice';
import { formatDate, isComplaintInOfficerJurisdiction } from '../../utils/helpers';
import MunicipalShell from './MunicipalShell';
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

const PAGE_SIZE = 8;

function MunicipalComplaints() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const tableDensity = useAppSelector(selectTableDensity);
  const { complaints, isLoading, error, loadComplaints } = useComplaints();

  const [statusFilter, setStatusFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);

  const areaComplaints = useMemo(
    () => complaints.filter((c) => isComplaintInOfficerJurisdiction(c, user)),
    [complaints, user]
  );

  const query = (appliedSearch || searchInput).trim().toLowerCase();

  const filteredComplaints = useMemo(
    () =>
      areaComplaints
        .filter((c) => {
          const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
          const matchesSearch =
            !query ||
            c.id.toLowerCase().includes(query) ||
            c.location.toLowerCase().includes(query) ||
            c.city.toLowerCase().includes(query) ||
            c.garbageType.toLowerCase().includes(query) ||
            (c.assignedEmployee && c.assignedEmployee.toLowerCase().includes(query));
          return matchesStatus && matchesSearch;
        })
        .sort((a, b) => {
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return sortBy === 'newest' ? dateB - dateA : dateA - dateB;
        }),
    [areaComplaints, statusFilter, query, sortBy]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredComplaints.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedComplaints = filteredComplaints.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const cellPadding = tableDensity === 'compact' ? '9px 12px' : '14px 18px';

  return (
    <MunicipalShell>
      <div className="dashboard-header">
        <div>
          <h1>Complaint Management</h1>
          <p>
            Showing complaints within{' '}
            <strong>{user?.jurisdiction || user?.assignedCity || 'your authorized area'}</strong>
            {Array.isArray(user?.authorizedAreas) && user.authorizedAreas.length > 0
              ? ` (${user.authorizedAreas.join(', ')})`
              : ''}
            .
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="form-select"
            style={{ width: 'auto', minHeight: '38px', padding: '6px 12px' }}
            aria-label="Sort complaints"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => dispatch(toggleTableDensityAction())}
          >
            Density: {tableDensity === 'compact' ? 'Compact' : 'Comfortable'}
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={loadComplaints} />

      <div className="toolbar-card">
        <div className="filter-pills">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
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
          placeholder="Search ID, locality, category..."
          ariaLabel="Search municipal complaints"
        />
      </div>

      {isLoading ? (
        <LoadingState message="Loading municipal complaints..." />
      ) : areaComplaints.length === 0 ? (
        <EmptyState
          title={`No complaints in ${user?.jurisdiction || 'your authorized area'}`}
          message="There are currently no garbage reports filed within your municipal jurisdiction."
        />
      ) : filteredComplaints.length === 0 ? (
        <EmptyState
          title="No matching complaints"
          message="Try adjusting your search query or status filter."
          action={
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setStatusFilter('All');
                setSearchInput('');
                setAppliedSearch('');
              }}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="desktop-only-table table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>ID / Category</th>
                  <th>Locality</th>
                  <th>Reported</th>
                  <th>Status</th>
                  <th>Assigned Worker &amp; Vehicle</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pagedComplaints.map((item) => (
                  <tr key={item.id}>
                    <td style={{ padding: cellPadding }}>
                      <strong>{item.id}</strong>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {item.garbageType}
                      </div>
                    </td>
                    <td style={{ padding: cellPadding }}>
                      <div>{item.location}</div>
                      <small style={{ color: 'var(--text-muted)' }}>{item.city}</small>
                    </td>
                    <td style={{ padding: cellPadding, fontSize: '0.86rem' }}>
                      {formatDate(item.createdAt)}
                    </td>
                    <td style={{ padding: cellPadding }}>
                      <StatusBadge status={item.status} />
                    </td>
                    <td style={{ padding: cellPadding, fontSize: '0.88rem' }}>
                      {item.assignedEmployee ? (
                        <div>
                          <div>{item.assignedEmployee}</div>
                          {item.vehicle && (
                            <small style={{ color: 'var(--text-muted)' }}>{item.vehicle}</small>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td style={{ padding: cellPadding }}>
                      <Link
                        to={`/municipal/complaints/${item.id}`}
                        className="btn btn-primary btn-sm"
                      >
                        {item.status === 'Awaiting Verification' ? 'Verify' : 'Manage'} →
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
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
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
                  <span>Worker: {item.assignedEmployee || 'Unassigned'}</span>
                  <span>Vehicle: {item.vehicle || '—'}</span>
                </div>
                <Link
                  to={`/municipal/complaints/${item.id}`}
                  className="btn btn-primary btn-sm"
                >
                  {item.status === 'Awaiting Verification' ? 'Inspect & Verify' : 'Open Record'} →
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
    </MunicipalShell>
  );
}

export default MunicipalComplaints;
