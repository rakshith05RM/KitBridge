import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client';
import {
  Empty,
  ErrorAlert,
  Loading,
  Pill,
  SuccessAlert,
  errorMessage,
} from '../../components/ui';
import { formatDate } from '../../utils/format';

export const IssuePage = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/borrow-requests/approved');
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

  const setDraft = (id, key, value) =>
    setDrafts((d) => ({ ...d, [id]: { ...(d[id] || {}), [key]: value } }));

  const issue = async (request) => {
    const draft = drafts[request._id] || {};
    const quantity = Number(draft.quantity || request.quantity);
    setError('');
    setSuccess('');
    setBusyId(request._id);
    try {
      await api.post(`/issues/${request._id}`, {
        quantity,
        dueDate: draft.dueDate || undefined,
      });
      setSuccess(`Issued ${quantity} x ${request.equipment && request.equipment.name}.`);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  if (loading) return <Loading label="Loading approved requests…" />;

  return (
    <div>
      <h1>Issue Equipment</h1>
      <ErrorAlert error={error} />
      <SuccessAlert message={success} />
      {requests.length === 0 ? (
        <Empty>No approved requests are waiting to be issued.</Empty>
      ) : (
        requests.map((r) => {
          const draft = drafts[r._id] || {};
          return (
            <div className="card" key={r._id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0 }}>
                  {r.equipment && r.equipment.name} × {r.quantity}
                </h3>
                <Pill tone="good">
                  {(r.equipment && r.equipment.availableQuantity) ?? '—'} available now
                </Pill>
              </div>
              <p className="muted">
                Student: {r.student && r.student.name} ({r.student && r.student.email})
                {r.purpose ? ` · ${r.purpose}` : ''}
                {r.dueDate ? ` · Due: ${formatDate(r.dueDate)}` : ''}
              </p>
              <div className="form-inline" style={{ marginBottom: 0 }}>
                <label className="field">
                  Issue quantity
                  <input
                    type="number"
                    min="1"
                    max={r.quantity}
                    value={draft.quantity ?? r.quantity}
                    onChange={(e) => setDraft(r._id, 'quantity', e.target.value)}
                  />
                </label>
                <label className="field">
                  Due date
                  <input
                    type="date"
                    value={draft.dueDate || (r.dueDate ? String(r.dueDate).slice(0, 10) : '')}
                    onChange={(e) => setDraft(r._id, 'dueDate', e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="btn"
                  disabled={busyId === r._id}
                  onClick={() => issue(r)}
                >
                  {busyId === r._id ? 'Issuing…' : 'Issue equipment'}
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
