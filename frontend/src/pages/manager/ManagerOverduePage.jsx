import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { Empty, ErrorAlert, Loading, errorMessage } from '../../components/ui';
import { formatDate } from '../../utils/format';

export const ManagerOverduePage = () => {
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

  if (loading) return <Loading label="Loading overdue items…" />;
  if (error) return <ErrorAlert error={error} />;

  return (
    <div>
      <h1>Overdue Equipment</h1>
      {overdue.length === 0 ? (
        <Empty>Nothing is overdue in your institution.</Empty>
      ) : (
        <div className="card table-scroll">
          <table>
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Student</th>
                <th>Outstanding</th>
                <th>Due date</th>
              </tr>
            </thead>
            <tbody>
              {overdue.map((r) => (
                <tr key={r._id}>
                  <td>{r.equipment && r.equipment.name}</td>
                  <td>
                    {r.student && r.student.name}
                    <span className="muted"> ({r.student && r.student.email})</span>
                  </td>
                  <td>{r.outstandingQuantity}</td>
                  <td>{formatDate(r.dueDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted">
        Record returns from the <Link to="/manager/returns">Returns page</Link>. Overdue
        notifications are generated automatically for students and staff.
      </p>
    </div>
  );
};
