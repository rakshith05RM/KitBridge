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

const emptyForm = {
  name: '',
  category: 'General',
  description: '',
  condition: '',
  totalQuantity: '',
};

export const EquipmentManagePage = () => {
  const [equipment, setEquipment] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const data = await api.get(`/equipment${qs}`);
      setEquipment(data.equipment || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim() || 'General',
        description: form.description,
        condition: form.condition,
        totalQuantity: Number(form.totalQuantity),
      };
      if (editingId) {
        await api.put(`/equipment/${editingId}`, payload);
        setSuccess(`Updated ${payload.name}.`);
      } else {
        await api.post('/equipment', payload);
        setSuccess(`Added ${payload.name}.`);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item._id);
    setForm({
      name: item.name || '',
      category: item.category || 'General',
      description: item.description || '',
      condition: item.condition || '',
      totalQuantity: String(item.totalQuantity ?? ''),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete ${item.name}? This cannot be undone.`)) return;
    setError('');
    setSuccess('');
    try {
      await api.del(`/equipment/${item._id}`);
      setSuccess(`Deleted ${item.name}.`);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div>
      <h1>Manage Equipment</h1>
      <ErrorAlert error={error} />
      <SuccessAlert message={success} />

      <form className="card" onSubmit={submit}>
        <h2>{editingId ? 'Edit equipment' : 'Add equipment'}</h2>
        <label className="field">
          Name
          <input type="text" required value={form.name} onChange={setField('name')} placeholder="e.g. Cricket bat" />
        </label>
        <label className="field">
          Category
          <input type="text" value={form.category} onChange={setField('category')} placeholder="General" />
        </label>
        <label className="field">
          Description
          <textarea value={form.description} onChange={setField('description')} placeholder="Optional details" />
        </label>
        <label className="field">
          Condition note
          <input type="text" value={form.condition} onChange={setField('condition')} placeholder="Optional" />
        </label>
        <label className="field">
          Total quantity
          <input type="number" required min="0" value={form.totalQuantity} onChange={setField('totalQuantity')} />
        </label>
        <div className="row-actions">
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Saving…' : editingId ? 'Save changes' : 'Add equipment'}
          </button>
          {editingId && (
            <button type="button" className="btn btn-secondary" onClick={resetForm}>
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <div className="card">
        <div className="form-inline" style={{ marginBottom: '0.75rem' }}>
          <label className="field" style={{ flex: '1 1 240px' }}>
            Search equipment
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or category" />
          </label>
        </div>
        {loading ? (
          <Loading label="Loading equipment…" />
        ) : equipment.length === 0 ? (
          <Empty>No equipment in your institution yet.</Empty>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Available / Total</th>
                  <th>Damaged</th>
                  <th>Lost</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {equipment.map((item) => (
                  <tr key={item._id}>
                    <td>{item.name}</td>
                    <td>{item.category}</td>
                    <td>
                      <Pill tone={item.availableQuantity > 0 ? 'good' : 'bad'}>
                        {item.availableQuantity} / {item.totalQuantity}
                      </Pill>
                    </td>
                    <td>{item.damagedQuantity}</td>
                    <td>{item.lostQuantity}</td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(item)}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(item)}>
                          Delete
                        </button>
                      </div>
                    </td>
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
