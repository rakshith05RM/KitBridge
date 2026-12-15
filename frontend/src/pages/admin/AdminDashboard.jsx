import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { ErrorAlert, Loading, StatusPill, errorMessage } from '../../components/ui';
import { formatDate } from '../../utils/format';

export const AdminDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/institution-admin')
      .then((data) => setDashboard(data.dashboard))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <ErrorAlert error={error} />;
  if (!dashboard) return <Loading label="Loading admin dashboard…" />;

  const { usersByRole } = dashboard;

  return (
    <div>
      <h1>Institution Admin Dashboard</h1>

      <div className="grid">
        <div className="stat">
          <div className="value">{usersByRole.student}</div>
          <div className="label">Students</div>
        </div>
        <div className="stat">
          <div className="value">{usersByRole.sports_manager}</div>
          <div className="label">Sports managers</div>
        </div>
        <div className="stat">
          <div className="value">{usersByRole.institution_admin}</div>
          <div className="label">Institution admins</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.equipmentCount}</div>
          <div className="label">Equipment types</div>
        </div>
      </div>

      <div className="grid">
        <div className="stat">
          <div className="value">{dashboard.totalQuantity}</div>
          <div className="label">Total units owned</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.availableQuantity}</div>
          <div className="label">Available now</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.outstandingQuantity}</div>
          <div className="label">Currently issued</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.overdueCount}</div>
          <div className="label">Overdue</div>
        </div>
      </div>

      <div className="grid">
        <div className="stat">
          <div className="value">{dashboard.damagedQuantity}</div>
          <div className="label">Damaged (written off)</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.lostQuantity}</div>
          <div className="label">Lost (written off)</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.pendingApprovalCount}</div>
          <div className="label">Pending approvals</div>
        </div>
      </div>

      <div className="card">
        <h2>Soonest outstanding returns</h2>
        {dashboard.outstandingRequests.length === 0 ? (
          <p className="muted">Nothing is currently issued.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Student</th>
                  <th>Outstanding</th>
                  <th>Due date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.outstandingRequests.map((r) => (
                  <tr key={r._id}>
                    <td>{r.equipment && r.equipment.name}</td>
                    <td>{r.student && r.student.name}</td>
                    <td>{r.outstandingQuantity}</td>
                    <td>{formatDate(r.dueDate)}</td>
                    <td><StatusPill status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
