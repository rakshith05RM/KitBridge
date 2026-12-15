import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  student: 'Student',
  sports_manager: 'Sports Manager',
  institution_admin: 'Institution Admin',
};

// Shared shell for authenticated pages: brand, role-aware nav, the
// caller's notification unread badge, and logout.
export const Layout = ({ links }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);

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

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="brand">
          KitBridge
        </Link>
        <nav className="topnav">
          {(links || []).map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="topbar-user">
          <Link to="/notifications" className="badge-link">
            Notifications
            {unread > 0 ? <span className="badge">{unread}</span> : null}
          </Link>
          <span className="user-meta">
            {user && user.name}
            {user && (
              <small>
                {ROLE_LABELS[user.role] || user.role}
                {user.institution ? ` · ${user.institution}` : ''}
              </small>
            )}
          </span>
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
};
