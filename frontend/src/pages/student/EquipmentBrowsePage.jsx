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

export const EquipmentBrowsePage = () => {
  const [equipment, setEquipment] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [requests, setRequests] = useState({});
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category.trim()) params.set('category', category.trim());
      const qs = params.toString();
      const data = await api.get(`/equipment${qs ? `?${qs}` : ''}`);
      setEquipment(data.equipment || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (id, key, value) =>
    setRequests((r) => ({ ...r, [id]: { ...(r[id] || {}), [key]: value } }));

  const submitRequest = async (item) => {
    const draft = requests[item._id] || {};
    const quantity = Number(draft.quantity || 1);
    setError('');
    setSuccess('');
    setBusyId(item._id);
    try {
      await api.post('/borrow-requests', {
        equipmentId: item._id,
        quantity,
        purpose: draft.purpose || '',
      });
      setSuccess(`Requested ${quantity} x ${item.name}. Track it under My Requests.`);
      setRequests((r) => ({ ...r, [item._id]: {} }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div>
      <h1>Browse Equipment</h1>
      <ErrorAlert error={error} />
      <SuccessAlert message={success} />

      <form
        className="card form-inline"
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <label className="field">
          Search
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, category or description"
          />
        </label>
        <label className="field">
          Category
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="All categories"
          />
        </label>
        <button className="btn btn-secondary" type="submit">Search</button>
      </form>

      {loading ? (
        <Loading label="Loading equipment…" />
      ) : equipment.length === 0 ? (
        <Empty>No equipment found in your institution for this search.</Empty>
      ) : (
        equipment.map((item) => {
          const draft = requests[item._id] || {};
          const available = item.availableQuantity > 0;
          return (
            <div className="card" key={item._id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                <div>
                  <h3 style={{ margin: '0 0 0.25rem' }}>{item.name}</h3>
                  <span className="muted">
                    {item.category}
                    {item.description ? ` · ${item.description}` : ''}
                  </span>
                </div>
                <Pill tone={available ? 'good' : 'bad'}>
                  {item.availableQuantity} available / {item.totalQuantity} total
                </Pill>
              </div>

              <div className="form-inline" style={{ marginTop: '1rem', marginBottom: 0 }}>
                <label className="field">
                  Quantity
                  <input
                    type="number"
                    min="1"
                    value={draft.quantity ?? 1}
                    onChange={(e) => setField(item._id, 'quantity', e.target.value)}
                  />
                </label>
                <label className="field" style={{ flex: '1 1 260px' }}>
                  Purpose (optional)
                  <input
                    type="text"
                    value={draft.purpose || ''}
                    onChange={(e) => setField(item._id, 'purpose', e.target.value)}
                    placeholder="e.g. Training session"
                  />
                </label>
                <button
                  type="button"
                  className="btn"
                  disabled={busyId === item._id}
                  onClick={() => submitRequest(item)}
                >
                  {busyId === item._id ? 'Requesting…' : 'Request equipment'}
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
