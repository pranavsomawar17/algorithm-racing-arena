import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Code2,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Terminal,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { subscribeSocketStatus } from '../socket/socketClient';
import { isDemoMode } from '../demo/demoConfig';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [socketStatus, setSocketStatus] = useState('disconnected');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    return subscribeSocketStatus(setSocketStatus);
  }, []);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const statusLabels = {
    connected: 'Live sync',
    connecting: 'Connecting',
    reconnecting: 'Reconnecting',
    disconnected: 'Offline',
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand-logo" onClick={() => setMenuOpen(false)}>
          <div className="brand-icon">
            <Terminal size={18} strokeWidth={2.5} />
          </div>
          <div>
            <div>Algorithm Arena</div>
            <div className="brand-sub">Powered by Codyza</div>
          </div>
        </Link>

        {isAuthenticated && (
          <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <LayoutDashboard size={16} />
              Dashboard
            </NavLink>
            <NavLink
              to="/challenges"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Code2 size={16} />
              Challenges
            </NavLink>
            <NavLink
              to="/profile"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <User size={16} />
              Profile
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <Shield size={16} />
                Admin
              </NavLink>
            )}
          </nav>
        )}

        <div className="nav-actions">
          {isDemoMode() && (
            <span className="badge badge-violet" title="Running in-browser interactive demo mode">
              Interactive Demo
            </span>
          )}
          {isAuthenticated ? (
            <>
              <span className={`conn-pill ${socketStatus}`} title="WebSocket synchronization status">
                <span className="conn-dot" />
                {statusLabels[socketStatus] || socketStatus}
              </span>
              <Link to="/profile" className="btn btn-secondary btn-sm" title="Player Profile">
                <span
                  className="avatar-circle"
                  style={{
                    background: user?.avatarColor || '#F4BAA3',
                    width: 22,
                    height: 22,
                    fontSize: '0.7rem',
                  }}
                >
                  {user?.username?.slice(0, 2).toUpperCase()}
                </span>
                <span>{user?.username}</span>
                <span className="badge badge-cyan">
                  <Trophy size={11} />
                  {user?.stats?.rating ?? 1000}
                </span>
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleLogout}
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
              <button
                type="button"
                className="nav-toggle"
                aria-label="Toggle navigation menu"
                onClick={() => setMenuOpen((prev) => !prev)}
              >
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
