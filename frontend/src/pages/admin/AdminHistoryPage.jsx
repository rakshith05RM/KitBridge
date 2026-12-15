import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Empty, ErrorAlert, Loading, Pill, errorMessage } from '../../components/ui';
import { formatDateTime } from '../../utils/format';

const TYPE_OPTIONS = [
  '',
  'requested',
  'approved',
  'rejected',
  'cancelled',
  'issued',
  'returned',
  'damaged',
  'lost',
];

export const AdminHistoryPage = () => {
  const [transactions, setTransactions] = useState([]);
  const [type, setType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (type) params.set('type', type);
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const qs = params.toString();
      const data = await api.get(`/history${qs ? `?${qs}` : ''}`);
      setTransactions(data.transactions || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [type, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <h1>Institution History</h1>
      <ErrorAlert error={error} />

      <div className="card form-inline">
        <label className="field">
          Event type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {TYPE_OPTIONS.map((t) => (
              <option key={t || 'all'} value={t}>
                {t || 'All events'}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          From
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="field">
          To
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>

      <div className="card">
        {loading ? (
          <Loading label="Loading history…" />
        ) : transactions.length === 0 ? (
          <Empty>No history matches these filters.</Empty>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Event</th>
                  <th>Equipment</th>
                  <th>Student</th>
                  <th>Actor</th>
                  <th>Quantity</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t._id}>
                    <td>{formatDateTime(t.createdAt)}</td>
                    <td>
                      <Pill tone={t.type === 'damaged' || t.type === 'lost' ? 'bad' : t.type === 'rejected' ? 'bad' : undefined}>
                        {t.type}
                      </Pill>
                    </td>
                    <td>{t.equipment && t.equipment.name}</td>
                    <td>{t.student && t.student.name}</td>
                    <td>
                      {t.actor && t.actor.name}
                      <span className="muted"> ({t.actor && t.actor.role})</span>
                    </td>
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
    </div>
  );
};
