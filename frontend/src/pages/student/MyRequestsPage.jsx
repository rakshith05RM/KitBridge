import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client';
import {
  Empty,
  ErrorAlert,
  Loading,
  StatusPill,
  SuccessAlert,
  errorMessage,
} from '../../components/ui';
import { formatDate } from '../../utils/format';

export const MyRequestsPage = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/borrow-requests/me');
      setRequests(data.borrowRequests || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (id) => {
    setError('');
    setSuccess('');
    setBusyId(id);
    try {
      await api.post(`/borrow-requests/${id}/cancel`);
      setSuccess('Request cancelled.');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  if (loading) return <Loading label="Loading your requests…" />;

  return (
    <div>
      <h1>My Requests</h1>
      <ErrorAlert error={error} />
      <SuccessAlert message={success} />
      {requests.length === 0 ? (
        <Empty>You have not submitted any borrow requests yet.</Empty>
      ) : (
        <div className="card table-scroll">
          <table>
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Qty</th>
                <th>Issued / Returned</th>
                <th>Due date</th>
                <th>Status</th>
                <th>Decision note</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r._id}>
                  <td>{r.equipment && r.equipment.name}</td>
                  <td>{r.quantity}</td>
                  <td>
                    {r.issuedQuantity} / {r.returnedQuantity}
                    {r.outstandingQuantity > 0 ? ` (${r.outstandingQuantity} out)` : ''}
                  </td>
                  <td>{formatDate(r.dueDate || r.requestedDueDate)}</td>
                  <td><StatusPill status={r.status} /></td>
                  <td>{r.decisionNote || '—'}</td>
                  <td>
                    {r.status === 'pending' && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={busyId === r._id}
                        onClick={() => cancel(r._id)}
                      >
                        {busyId === r._id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
