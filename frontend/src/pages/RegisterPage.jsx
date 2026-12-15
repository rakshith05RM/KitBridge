
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { homeForRole } from '../components/ProtectedRoute';
import { ErrorAlert, errorMessage } from '../components/ui';

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [institutions, setInstitutions] = useState([]);
  const [loadingInstitutions, setLoadingInstitutions] = useState(true);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    institutionId: '',
  });

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get('/institutions')
      .then((data) => setInstitutions(data.institutions || []))
      .catch(() => {
        setInstitutions([]);
        setError('Unable to load institutions. Please refresh the page.');
      })
      .finally(() => setLoadingInstitutions(false));
  }, []);

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.institutionId) {
      setError('Please select your institution.');
      return;
    }

    setBusy(true);

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        institutionId: form.institutionId,
      };

      const user = await register(payload);
      navigate(homeForRole(user.role), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={onSubmit}>
        <h1>Create student account</h1>

        <p className="subtitle">
          Public registration always creates a student account.
        </p>

        <ErrorAlert error={error} />

        <label className="field">
          Full name
          <input
            type="text"
            required
            autoComplete="name"
            value={form.name}
            onChange={set('name')}
            placeholder="Your name"
          />
        </label>

        <label className="field">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={set('email')}
            placeholder="you@example.com"
          />
        </label>

        <label className="field">
          Password
          <input
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={form.password}
            onChange={set('password')}
            placeholder="At least 6 characters"
          />
        </label>

        <label className="field">
          Institution
          <select
            required
            value={form.institutionId}
            onChange={set('institutionId')}
            disabled={loadingInstitutions || institutions.length === 0}
          >
            <option value="">
              {loadingInstitutions
                ? 'Loading institutions...'
                : institutions.length === 0
                  ? 'No institutions available'
                  : 'Choose your institution'}
            </option>

            {institutions.map((inst) => (
              <option key={inst._id} value={inst._id}>
                {inst.name}
              </option>
            ))}
          </select>
        </label>

        <button
          className="btn"
          type="submit"
          disabled={busy || loadingInstitutions || institutions.length === 0}
          style={{ width: '100%' }}
        >
          {busy ? 'Creating account...' : 'Create account'}
        </button>

        <p className="muted" style={{ marginTop: '1rem' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
};
