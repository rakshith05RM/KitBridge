import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Empty, ErrorAlert, Loading, errorMessage } from '../../components/ui';
import { formatDate } from '../../utils/format';

export const StudentOverduePage = () => {
  const [overdue, setOverdue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/returns/overdue')
      .then((data) => setOverdue(data.overdue || []))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading label="Checking overdue items…" />;
  if (error) return <ErrorAlert error={error} />;

  return (
    <div>
      <h1>My Overdue Items</h1>
      {overdue.length === 0 ? (
        <Empty>Nothing is overdue. Nice — keep it that way.</Empty>
      ) : (
        <div className="card table-scroll">
          <table>
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Outstanding</th>
                <th>Due date</th>
              </tr>
            </thead>
            <tbody>
              {overdue.map((r) => (
                <tr key={r._id}>
                  <td>{r.equipment && r.equipment.name}</td>
                  <td>{r.outstandingQuantity}</td>
                  <td>{formatDate(r.dueDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Please return overdue equipment through your sports manager's office.</p>
        </div>
      )}
    </div>
  );
};
