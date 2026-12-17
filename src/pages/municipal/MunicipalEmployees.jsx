import { useMemo } from 'react';
import { useComplaints } from '../../context/ComplaintContext';
import { useAppSelector } from '../../store/hooks';
import { selectCurrentUser } from '../../store/slices/authSlice';
import { mockEmployees } from '../../data/mockData';
import { isComplaintInOfficerJurisdiction } from '../../utils/helpers';
import MunicipalShell from './MunicipalShell';

function MunicipalEmployees() {
  const user = useAppSelector(selectCurrentUser);
  const { complaints } = useComplaints();

  const areaComplaints = useMemo(
    () => complaints.filter((c) => isComplaintInOfficerJurisdiction(c, user)),
    [complaints, user]
  );

  return (
    <MunicipalShell>
      <div className="dashboard-header">
        <div>
          <h1>Sanitation Employees &amp; Vehicles</h1>
          <p>View registered field staff, assigned zones, vehicles, and active task loads.</p>
        </div>
      </div>

      <div className="grid-2">
        {mockEmployees.map((emp) => {
          const assignedTasks = areaComplaints.filter(
            (c) =>
              (c.assignedEmployeeId === emp.id || c.assignedEmployee === emp.name) &&
              c.status !== 'Resolved'
          );
          const completedCount = areaComplaints.filter(
            (c) =>
              (c.assignedEmployeeId === emp.id || c.assignedEmployee === emp.name) &&
              c.status === 'Resolved'
          ).length;

          return (
            <article key={emp.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                <div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                    {emp.id}
                  </span>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--dark)' }}>
                    {emp.name}
                  </h2>
                </div>
                <span
                  className={`status-badge ${
                    assignedTasks.length === 0 ? 'status-resolved' : 'status-assigned'
                  }`}
                >
                  {assignedTasks.length === 0 ? 'Available' : `${assignedTasks.length} Active`}
                </span>
              </div>

              <div className="grid-2" style={{ fontSize: '0.88rem' }}>
                <div>
                  <strong style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>AREA</strong>
                  <div>{emp.area}</div>
                </div>
                <div>
                  <strong style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>VEHICLE</strong>
                  <div>{emp.vehicle}</div>
                </div>
                <div>
                  <strong style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>PHONE</strong>
                  <div>{emp.phone}</div>
                </div>
                <div>
                  <strong style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>RESOLVED</strong>
                  <div>{completedCount} tasks</div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </MunicipalShell>
  );
}

export default MunicipalEmployees;
