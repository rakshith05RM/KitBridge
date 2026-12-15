import { formatDate } from '../utils/format';

export const ErrorAlert = ({ error }) =>
  error ? <div className="alert alert-error">{error}</div> : null;

export const SuccessAlert = ({ message }) =>
  message ? <div className="alert alert-success">{message}</div> : null;

export const Loading = ({ label = 'Loading…' }) => (
  <div className="empty">{label}</div>
);

export const Empty = ({ children }) => <div className="empty">{children}</div>;

const STATUS_CLASSES = {
  pending: 'pill-warn',
  approved: 'pill-good',
  issued: 'pill-good',
  partially_returned: 'pill-warn',
  returned: 'pill-muted',
  rejected: 'pill-bad',
  cancelled: 'pill-muted',
};

export const StatusPill = ({ status }) => (
  <span className={`pill ${STATUS_CLASSES[status] || 'pill-muted'}`}>
    {String(status || '').replace(/_/g, ' ')}
  </span>
);

export const Pill = ({ tone, children }) => (
  <span className={`pill ${tone ? `pill-${tone}` : 'pill-muted'}`}>{children}</span>
);

export const errorMessage = (err) =>
  (err && err.message) || 'Something went wrong. Please try again.';

export const dateOrDash = formatDate;
