import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Empty, ErrorAlert, Loading, Pill, errorMessage } from '../../components/ui';
import { formatDateTime } from '../../utils/format';

export const StudentHistoryPage = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/history')
      .then((data) => setTransactions(data.transactions || []))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading label="Loading your history…" />;
  if (error) return <ErrorAlert error={error} />;

  return (
    <div>
      <h1>My Borrowing History</h1>
      {transactions.length === 0 ? (
        <Empty>No borrowing activity yet.</Empty>
      ) : (
        <div className="card table-scroll">
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Event</th>
                <th>Equipment</th>
                <th>Quantity</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t._id}>
                  <td>{formatDateTime(t.createdAt)}</td>
                  <td>
                    <Pill tone={t.type === 'damaged' || t.type === 'lost' ? 'bad' : t.type === 'returned' || t.type === 'approved' || t.type === 'issued' ? 'good' : undefined}>
                      {t.type}
                    </Pill>
                  </td>
                  <td>{t.equipment && t.equipment.name}</td>
                  <td>
                    {t.quantity}
                    {t.type === 'returned' && (
                      <span className="muted">
                        {' '}
                        ({t.goodQuantity || 0} good, {t.damagedQuantity || 0} damaged, {t.lostQuantity || 0} lost)
                      </span>
                    )}
                  </td>
                  <td>{t.note || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
