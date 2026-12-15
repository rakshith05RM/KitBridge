import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { ErrorAlert, Empty, Loading, Pill, errorMessage } from '../components/ui';
import { formatDateTime } from '../utils/format';

export const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await api.post(`/notifications/${id}/read`);
      setNotifications((list) =>
        list.map((n) => (n._id === id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((count) => Math.max(count - 1, 0));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const markAll = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications((list) => list.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (loading) return <Loading label="Loading notifications…" />;

  return (
    <div>
      <h1>Notifications {unreadCount > 0 && <Pill tone="bad">{unreadCount} unread</Pill>}</h1>
      <ErrorAlert error={error} />
      <div className="row-actions" style={{ marginBottom: '1rem' }}>
        <button type="button" className="btn btn-secondary" onClick={markAll} disabled={unreadCount === 0}>
          Mark all read
        </button>
      </div>
      {notifications.length === 0 ? (
        <Empty>No notifications yet. Request approvals, issues and overdue alerts will appear here.</Empty>
      ) : (
        notifications.map((n) => (
          <div className="card" key={n._id} style={n.isRead ? undefined : { borderLeft: '4px solid var(--accent)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
              <strong>{n.title}</strong>
              <span className="muted">{formatDateTime(n.createdAt)}</span>
            </div>
            <p style={{ margin: '0.35rem 0' }}>{n.message}</p>
            <div className="row-actions">
              <Pill tone={n.type === 'overdue' ? 'bad' : undefined}>{String(n.type).replace(/_/g, ' ')}</Pill>
              {!n.isRead && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => markRead(n._id)}>
                  Mark read
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
};
