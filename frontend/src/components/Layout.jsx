import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  student: 'Student',
  sports_manager: 'Sports Manager',
  institution_admin: 'Institution Admin',
};

const initialsFor = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'KB';

export const Layout = ({ links }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/notifications')
      .then((data) => {
        if (!cancelled) setUnread(data.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleLabel = ROLE_LABELS[user?.role] || user?.role || 'Workspace';

  return (
    <div className={`shell${menuOpen ? ' sidebar-open' : ''}`}>
      {menuOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside className="sidebar" aria-label="Application sidebar">
        <Link
          to="/"
          className="brand"
          aria-label="KitBridge home"
          onClick={() => setMenuOpen(false)}
        >
          <span className="brand-mark" aria-hidden="true">
            KB
          </span>
          <span className="brand-copy">
            <span className="brand-name">KitBridge</span>
            <span className="brand-caption">Equipment, in sync</span>
          </span>
        </Link>

        <nav
          id="primary-navigation"
          className="sidebar-nav"
          aria-label="Main navigation"
        >
          {(links || []).map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <strong>Sports equipment management</strong>
          <span>Borrowing, returns and inventory</span>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <button
            type="button"
            className="menu-toggle"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 7h16M4 12h16M4 17h16"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <div className="topbar-context">
            <strong>{roleLabel} workspace</strong>
            <small>Equipment lifecycle management</small>
          </div>

          <div className="topbar-user">
            <Link to="/notifications" className="notification-link">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                <path d="M10 21h4" />
              </svg>
              <span className="notification-label">Notifications</span>
              {unread > 0 ? (
                <span className="badge" aria-label={`${unread} unread`}>
                  {unread}
                </span>
              ) : null}
            </Link>
            <div className="user-chip">
              <span className="user-avatar" aria-hidden="true">
                {initialsFor(user?.name)}
              </span>
              <span className="user-meta">
                <strong>{user?.name}</strong>
                <small>
                  {roleLabel}
                  {user?.institution ? ` · ${user.institution}` : ''}
                </small>
              </span>
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
