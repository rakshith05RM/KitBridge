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
import { useAuth } from '../../context/AuthContext';

const ROLE_OPTIONS = [
  { value: 'student', label: 'Student' },
  { value: 'sports_manager', label: 'Sports Manager' },
  { value: 'institution_admin', label: 'Institution Admin' },
];

const roleLabel = (role) =>
  (ROLE_OPTIONS.find((r) => r.value === role) || {}).label || role;

export const UsersPage = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
  });
  const [busy, setBusy] = useState(false);
  const [roleDrafts, setRoleDrafts] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter) params.set('role', roleFilter);
      const qs = params.toString();
      const data = await api.get(`/users${qs ? `?${qs}` : ''}`);
      setUsers(data.users || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const create = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      // Institution is forced server-side to the admin's own; the payload
      // deliberately sends no institution values.
      await api.post('/users', {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      setSuccess(`Created ${form.email.trim()} as ${roleLabel(form.role)}.`);
      setForm({ name: '', email: '', password: '', role: 'student' });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const updateRole = async (target) => {
    const role = roleDrafts[target._id];
    if (!role || role === target.role) return;
    setError('');
    setSuccess('');
    try {
      await api.put(`/users/${target._id}`, { role });
      setSuccess(`Updated ${target.name} to ${roleLabel(role)}.`);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (target) => {
    if (!window.confirm(`Delete ${target.name} (${target.email})?`)) return;
    setError('');
    setSuccess('');
    try {
      await api.del(`/users/${target._id}`);
      setSuccess(`Deleted ${target.name}.`);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div>
      <h1>User Management</h1>
      <p className="muted">
        Accounts are always created inside your institution. The backend
        ignores any institution sent by the client.
      </p>
      <ErrorAlert error={error} />
      <SuccessAlert message={success} />

      <form className="card" onSubmit={create}>
        <h2>Create user in your institution</h2>
        <label className="field">
          Full name
          <input type="text" required value={form.name} onChange={setField('name')} placeholder="Full name" />
        </label>
        <label className="field">
          Email
          <input type="email" required value={form.email} onChange={setField('email')} placeholder="user@example.com" />
        </label>
        <label className="field">
          Temporary password
          <input type="password" required minLength={6} value={form.password} onChange={setField('password')} placeholder="At least 6 characters" />
        </label>
        <label className="field">
          Role
          <select value={form.role} onChange={setField('role')}>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </label>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Creating…' : 'Create user'}
        </button>
      </form>

      <div className="card">
        <div className="form-inline">
          <label className="field" style={{ flex: '1 1 220px' }}>
            Search users
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or email" />
          </label>
          <label className="field">
            Role filter
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="">All roles</option>
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </label>
        </div>

        {loading ? (
          <Loading label="Loading users…" />
        ) : users.length === 0 ? (
          <Empty>No users found in your institution.</Empty>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Change role</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {users.map((target) => (
                  <tr key={target._id}>
                    <td>
                      {target.name}
                      {currentUser && target._id === currentUser._id && (
                        <span className="muted"> (you)</span>
                      )}
                    </td>
                    <td>{target.email}</td>
                    <td><Pill>{roleLabel(target.role)}</Pill></td>
                    <td>
                      <div className="row-actions">
                        <select
                          value={roleDrafts[target._id] || target.role}
                          onChange={(e) =>
                            setRoleDrafts((d) => ({ ...d, [target._id]: e.target.value }))
                          }
                        >
                          {ROLE_OPTIONS.map((r) => (
                            <option key={r.value} value={r.value}>{r.label}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => updateRole(target)}
                        >
                          Save role
                        </button>
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={currentUser && target._id === currentUser._id}
                        onClick={() => remove(target)}
                      >
                        Delete
                      </button>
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
