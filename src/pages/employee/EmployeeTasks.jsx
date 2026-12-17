import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../../store/hooks';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { useComplaints } from '../../context/ComplaintContext';
import { formatDate } from '../../utils/helpers';
import EmployeeShell from './EmployeeShell';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import Pagination from '../../components/common/Pagination';
import LoadingState from '../../components/common/LoadingState';
import ErrorBanner from '../../components/common/ErrorBanner';
import EmptyState from '../../components/common/EmptyState';

const TASK_FILTERS = ['All', 'Assigned', 'In Progress', 'Awaiting Verification', 'Resolved'];
const PAGE_SIZE = 6;

function EmployeeTasks() {
  const user = useAppSelector(selectCurrentUser);
  const { complaints, isLoading, error, loadComplaints } = useComplaints();

  const [filter, setFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);

  const myTasks = useMemo(
    () =>
      complaints.filter(
        (c) =>
          c.assignedEmployeeId === user?.id ||
          (c.assignedEmployee &&
            user?.fullName &&
            c.assignedEmployee.toLowerCase() === user.fullName.toLowerCase())
      ),
    [complaints, user?.id, user?.fullName]
  );

  const query = (appliedSearch || searchInput).trim().toLowerCase();

  const filteredTasks = useMemo(
    () =>
      myTasks
        .filter((task) => {
          const matchesStatus = filter === 'All' || task.status === filter;
          const matchesQuery =
            !query ||
            task.id.toLowerCase().includes(query) ||
            task.location.toLowerCase().includes(query) ||
            task.city.toLowerCase().includes(query) ||
            task.garbageType.toLowerCase().includes(query);
          return matchesStatus && matchesQuery;
        })
        .sort((a, b) => {
          const dateA = new Date(a.assignedAt || a.createdAt || 0);
          const dateB = new Date(b.assignedAt || b.createdAt || 0);
          return sortBy === 'newest' ? dateB - dateA : dateA - dateB;
        }),
    [myTasks, filter, query, sortBy]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedTasks = filteredTasks.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <EmployeeShell>
      <div className="dashboard-header">
        <div>
          <h1>My Assigned Tasks</h1>
          <p>Only garbage cleanup tasks assigned to your account are shown here.</p>
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="form-select"
          style={{ width: 'auto', minHeight: '38px', padding: '6px 12px' }}
          aria-label="Sort assigned tasks"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      <ErrorBanner message={error} onRetry={loadComplaints} />

      <div className="toolbar-card">
        <div className="filter-pills">
          {TASK_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              className={`btn btn-sm ${filter === st ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter(st)}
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
          placeholder="Search task ID, locality, waste..."
          ariaLabel="Search assigned tasks"
        />
      </div>

      {isLoading ? (
        <LoadingState message="Loading your tasks..." />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          title="No matching tasks"
          message="No assigned tasks match your current filter."
          action={
            (filter !== 'All' || query) && (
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
                  <th>Address &amp; Locality</th>
                  <th>Vehicle</th>
                  <th>Assigned Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pagedTasks.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <strong>{task.id}</strong>
                    </td>
                    <td>{task.garbageType}</td>
                    <td>
                      <div>
                        {task.location}, {task.city}
                      </div>
                      {task.address && <small style={{ color: 'var(--text-muted)' }}>{task.address}</small>}
                    </td>
                    <td>{task.vehicle || 'N/A'}</td>
                    <td>{formatDate(task.assignedAt || task.createdAt)}</td>
                    <td>
                      <StatusBadge status={task.status} />
                    </td>
                    <td>
                      <Link to={`/employee/tasks/${task.id}`} className="btn btn-primary btn-sm">
                        Open Task →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-card-list">
            {pagedTasks.map((task) => (
              <article key={task.id} className="complaint-mobile-card">
                <div className="complaint-mobile-card-head">
                  <div>
                    <strong>{task.id}</strong>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {task.garbageType}
                    </div>
                  </div>
                  <StatusBadge status={task.status} />
                </div>
                <div className="complaint-mobile-meta">
                  <span>
                    {task.location}, {task.city}
                  </span>
                  <span>Vehicle: {task.vehicle || 'N/A'}</span>
                </div>
                <Link to={`/employee/tasks/${task.id}`} className="btn btn-primary btn-sm">
                  Open Task &amp; Upload Proof →
                </Link>
              </article>
            ))}
          </div>

          <Pagination
            currentPage={safePage}
            totalItems={filteredTasks.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
            itemLabel="tasks"
          />
        </>
      )}
    </EmployeeShell>
  );
}

export default EmployeeTasks;
