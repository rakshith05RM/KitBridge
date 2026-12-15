import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { ErrorAlert, Loading, Pill, errorMessage } from '../../components/ui';
import { formatDateTime } from '../../utils/format';

export const ManagerDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/sports-manager')
      .then((data) => setDashboard(data.dashboard))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <ErrorAlert error={error} />;
  if (!dashboard) return <Loading label="Loading manager dashboard…" />;

  return (
    <div>
      <h1>Sports Manager Dashboard</h1>

      <div className="grid">
        <div className="stat">
          <div className="value">{dashboard.pendingApprovalCount}</div>
          <div className="label">Pending approvals</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.issuedTodayCount}</div>
          <div className="label">Issued today</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.overdueCount}</div>
          <div className="label">Overdue items</div>
        </div>
        <div className="stat">
          <div className="value">{dashboard.lowStockEquipment.length}</div>
          <div className="label">Low-stock equipment</div>
        </div>
      </div>

      <div className="card">
        <h2>Low stock (available ≤ 2)</h2>
        {dashboard.lowStockEquipment.length === 0 ? (
          <p className="muted">Stock levels look healthy.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Category</th>
                  <th>Available</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.lowStockEquipment.map((item) => (
                  <tr key={item._id}>
                    <td>{item.name}</td>
                    <td>{item.category}</td>
                    <td><Pill tone={item.availableQuantity === 0 ? 'bad' : 'warn'}>{item.availableQuantity}</Pill></td>
                    <td>{item.totalQuantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Recent activity</h2>
        {dashboard.recentActivity.length === 0 ? (
          <p className="muted">No activity yet.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Event</th>
                  <th>Equipment</th>
                  <th>Student</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.recentActivity.map((t) => (
                  <tr key={t._id}>
                    <td>{formatDateTime(t.createdAt)}</td>
                    <td><Pill>{t.type}</Pill></td>
                    <td>{t.equipment && t.equipment.name}</td>
                    <td>{t.student && t.student.name}</td>
                    <td>{t.actor && t.actor.name}</td>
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
