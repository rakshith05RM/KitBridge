import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { ErrorAlert, Loading, SuccessAlert, errorMessage } from '../../components/ui';

export const InstitutionProfilePage = () => {
  const [institution, setInstitution] = useState(null);
  const [form, setForm] = useState({
    name: '',
    code: '',
    location: '',
    contactEmail: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get('/institutions/me')
      .then((data) => {
        setInstitution(data.institution);
        setForm({
          name: data.institution.name || '',
          code: data.institution.code || '',
          location: data.institution.location || '',
          contactEmail: data.institution.contactEmail || '',
        });
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const data = await api.put('/institutions/me', {
        name: form.name.trim(),
        code: form.code.trim(),
        location: form.location.trim(),
        contactEmail: form.contactEmail.trim(),
      });
      setInstitution(data.institution);
      setSuccess('Institution profile updated.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading label="Loading institution…" />;

  return (
    <div>
      <h1>My Institution</h1>
      <ErrorAlert error={error} />
      <SuccessAlert message={success} />

      {!institution ? (
        <div className="card">
          <p className="muted">
            No institution is linked to your account yet. An operator can
            link accounts with the migration/seed scripts.
          </p>
        </div>
      ) : (
        <form className="card" onSubmit={submit}>
          <h2>Edit institution profile</h2>
          <p className="muted">
            Only your own institution can be edited. Renaming to an existing
            institution name is rejected.
          </p>
          <label className="field">
            Name
            <input type="text" required value={form.name} onChange={setField('name')} />
          </label>
          <label className="field">
            Code
            <input type="text" value={form.code} onChange={setField('code')} placeholder="Optional short code" />
          </label>
          <label className="field">
            Location
            <input type="text" value={form.location} onChange={setField('location')} placeholder="Optional" />
          </label>
          <label className="field">
            Contact email
            <input type="email" value={form.contactEmail} onChange={setField('contactEmail')} placeholder="Optional" />
          </label>
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save institution'}
          </button>
        </form>
      )}
    </div>
  );
};
