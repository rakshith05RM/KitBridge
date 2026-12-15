import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { ErrorAlert, Loading, StatusPill, errorMessage } from '../../components/ui';
import { formatDate, formatDateTime } from '../../utils/format';

export const StudentDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/student')
      .then((data) => setDashboard(data.dashboard))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <ErrorAlert error={error} />;
  if (!dashboard) return <Loading label="Loading your dashboard…" />;

  return (
    <div>
      <h1>My Dashboard</h1>

      <div className="grid">
        <div className="stat">
          <div className="value">{dashboard.activeBorrowCount}</div>
          <div className="label">Active borrows</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.pendingRequestCount}</div>
          <div className="label">Pending requests</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.overdueCount}</div>
          <div className="label">Overdue items</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.unreadNotificationCount}</div>
          <div className="label">Unread notifications</div>
        </div>
      </div>

      <div className="card">
        <h2>Active borrows</h2>
        {dashboard.activeBorrows.length === 0 ? (
          <p className="muted">
            No active borrows. <Link to="/student/equipment">Browse equipment</Link> to make a request.
          </p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Outstanding</th>
                  <th>Due date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.activeBorrows.map((r) => (
                  <tr key={r._id}>
                    <td>{r.equipment && r.equipment.name}</td>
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

      <div className="card">
        <h2>Recent notifications</h2>
        {dashboard.recentNotifications.length === 0 ? (
          <p className="muted">No notifications yet.</p>
        ) : (
          dashboard.recentNotifications.map((n) => (
            <div key={n._id}>
              <strong>{n.title}</strong> — {n.message}{' '}
              <span className="muted">({formatDateTime(n.createdAt)})</span>
            </div>
          ))
        )}
        <p style={{ marginTop: '0.75rem' }}>
          <Link to="/notifications">View all notifications</Link>
        </p>
      </div>
    </div>
  );
};
