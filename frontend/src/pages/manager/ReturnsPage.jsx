import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/client';
import {
  Empty,
  ErrorAlert,
  Loading,
  SuccessAlert,
  errorMessage,
} from '../../components/ui';
import { formatDate, formatDateTime } from '../../utils/format';

export const ReturnsPage = () => {
  const [outstanding, setOutstanding] = useState([]);
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const returnsData = await api.get('/returns');
      setReturns(returnsData.returns || []);

      // Outstanding issued items come from the borrowing report (staff
      // endpoint), filtered to issued/partially-returned rows.

      const report = await api.get('/reports/borrowing');
      const rows = (report.report || []).filter(
        (row) => ['issued', 'partially_returned'].includes(row.status) && (row.outstandingQuantity || 0) > 0,
      );
      setOutstanding(rows);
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

  const recordReturn = async (row) => {
    const draft = drafts[row.borrowRequestId] || {};
    const body = {
      goodQuantity: Number(draft.good ?? row.outstandingQuantity),
      damagedQuantity: Number(draft.damaged || 0),
      lostQuantity: Number(draft.lost || 0),
      conditionNote: draft.note || '',
    };
    if (body.goodQuantity + body.damagedQuantity + body.lostQuantity < 1) {
      setError('A return must include at least 1 unit.');
      return;
    }
    setError('');
    setSuccess('');
    setBusyId(row.borrowRequestId);
    try {
      await api.post(`/returns/${row.borrowRequestId}`, body);
      setSuccess('Return recorded.');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  if (loading) return <Loading label="Loading returns…" />;

  return (
    <div>
      <h1>Receive Returns</h1>
      <ErrorAlert error={error} />
      <SuccessAlert message={success} />

      <div className="card">
        <h2>Outstanding equipment</h2>
        {outstanding.length === 0 ? (
          <Empty>Nothing is currently issued.</Empty>
        ) : (
          outstanding.map((row) => {
            const draft = drafts[row.borrowRequestId] || {};
            return (
              <div key={row.borrowRequestId} style={{ borderTop: '1px solid var(--line)', padding: '0.9rem 0' }}>
                <strong>
                  {row.equipment && row.equipment.name} — {row.student && row.student.name}
                </strong>{' '}
                <span className="muted">
                  {row.outstandingQuantity} outstanding · due {formatDate(row.dueDate)}
                </span>
                <div className="form-inline" style={{ marginTop: '0.6rem', marginBottom: 0 }}>
                  <label className="field">
                    Good
                    <input type="number" min="0" value={draft.good ?? row.outstandingQuantity} onChange={(e) => setDraft(row.borrowRequestId, 'good', e.target.value)} />
                  </label>
                  <label className="field">
                    Damaged
                    <input type="number" min="0" value={draft.damaged ?? 0} onChange={(e) => setDraft(row.borrowRequestId, 'damaged', e.target.value)} />
                  </label>
                  <label className="field">
                    Lost
                    <input type="number" min="0" value={draft.lost ?? 0} onChange={(e) => setDraft(row.borrowRequestId, 'lost', e.target.value)} />
                  </label>
                  <label className="field" style={{ flex: '1 1 200px' }}>
                    Condition note
                    <input type="text" value={draft.note || ''} onChange={(e) => setDraft(row.borrowRequestId, 'note', e.target.value)} placeholder="Optional" />
                  </label>
                  <button type="button" className="btn" disabled={busyId === row.borrowRequestId} onClick={() => recordReturn(row)}>
                    {busyId === row.borrowRequestId ? 'Recording…' : 'Record return'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="card">
        <h2>Recent returns</h2>
        {returns.length === 0 ? (
          <Empty>No returns recorded yet.</Empty>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Equipment</th>
                  <th>Student</th>
                  <th>Good / Damaged / Lost</th>
                  <th>Received by</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {returns.map((r) => (
                  <tr key={r._id}>
                    <td>{formatDateTime(r.createdAt)}</td>
                    <td>{r.equipment && r.equipment.name}</td>
                    <td>{r.student && r.student.name}</td>
                    <td>{r.goodQuantity} / {r.damagedQuantity} / {r.lostQuantity}</td>
                    <td>{r.receivedBy && r.receivedBy.name}</td>
                    <td>{r.conditionNote || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted">Damaged and lost units are written off from stock (no charges recorded in this version).</p>
      </div>
    </div>
  );
};
