import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client';
import {
  Empty,
  ErrorAlert,
  Loading,
  SuccessAlert,
  errorMessage,
} from '../../components/ui';
import { formatDate } from '../../utils/format';

export const PendingApprovalsPage = () => {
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
      const data = await api.get('/borrow-requests/pending');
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

  const decide = async (request, decision) => {
    const draft = drafts[request._id] || {};
    setError('');
    setSuccess('');
    setBusyId(request._id);
    try {
      await api.post(`/borrow-requests/${request._id}/decide`, {
        decision,
        dueDate: draft.dueDate || undefined,
        note: draft.note || '',
      });
      setSuccess(`${decision === 'approved' ? 'Approved' : 'Rejected'} request for ${request.equipment && request.equipment.name}.`);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  if (loading) return <Loading label="Loading pending requests…" />;

  return (
    <div>
      <h1>Pending Approvals</h1>
      <ErrorAlert error={error} />
      <SuccessAlert message={success} />
      {requests.length === 0 ? (
        <Empty>No pending requests in your institution.</Empty>
      ) : (
        requests.map((r) => {
          const draft = drafts[r._id] || {};
          return (
            <div className="card" key={r._id}>
              <h3 style={{ marginTop: 0 }}>
                {r.equipment && r.equipment.name} × {r.quantity}
              </h3>
              <p className="muted" style={{ marginTop: 0 }}>
                Student: {r.student && r.student.name} ({r.student && r.student.email})
                {r.purpose ? ` · Purpose: ${r.purpose}` : ''}
                {r.requestedDueDate ? ` · Requested due: ${formatDate(r.requestedDueDate)}` : ''}
              </p>
              <div className="form-inline" style={{ marginBottom: 0 }}>
                <label className="field">
                  Due date (on approve)
                  <input
                    type="date"
                    value={draft.dueDate || ''}
                    onChange={(e) => setDraft(r._id, 'dueDate', e.target.value)}
                  />
                </label>
                <label className="field" style={{ flex: '1 1 220px' }}>
                  Note (required when rejecting is recommended)
                  <input
                    type="text"
                    value={draft.note || ''}
                    onChange={(e) => setDraft(r._id, 'note', e.target.value)}
                    placeholder="Optional note / rejection reason"
                  />
                </label>
                <button
                  type="button"
                  className="btn"
                  disabled={busyId === r._id}
                  onClick={() => decide(r, 'approved')}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={busyId === r._id}
                  onClick={() => decide(r, 'rejected')}
                >
                  Reject
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
