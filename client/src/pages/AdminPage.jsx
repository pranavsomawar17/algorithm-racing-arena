import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Shield, XCircle } from 'lucide-react';
import { adminApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AdminPage() {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [tab, setTab] = useState('rooms');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, us, ch] = await Promise.all([
        adminApi.overview(),
        adminApi.users(),
        adminApi.challenges(),
      ]);
      setOverview(ov.overview);
      setUsers(us.users || []);
      setChallenges(ch.challenges || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCancelRoom = async (code) => {
    try {
      await adminApi.cancelRoom(code);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleSuspend = async (u) => {
    try {
      await adminApi.updateUser(u.id, { isSuspended: !u.isSuspended });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading && !overview) {
    return <LoadingSpinner label="Loading admin telemetry..." />;
  }

  const counts = overview?.counts || {};

  return (
    <div>
      <div className="card-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.55rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={22} color="#245B85" /> Arena Administration
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Monitor active rooms, submissions, user accounts, challenges, and anti-cheat audit logs.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadData}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Registered Users</div>
          <div className="stat-value">{counts.totalUsers ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Rooms</div>
          <div className="stat-value" style={{ color: 'var(--theme-cerulean-deep)' }}>
            {counts.activeRooms ?? 0}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Challenges</div>
          <div className="stat-value" style={{ color: 'var(--status-success-text)' }}>
            {counts.totalChallenges ?? 0}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Submissions</div>
          <div className="stat-value">{counts.totalSubmissions ?? 0}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {['rooms', 'audit', 'submissions', 'users', 'challenges'].map((t) => (
          <button
            key={t}
            type="button"
            className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div className="card">
        {tab === 'rooms' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Host</th>
                  <th>Status</th>
                  <th>Players</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {(overview?.activeRooms || []).map((r) => (
                  <tr key={r.code}>
                    <td className="mono">{r.code}</td>
                    <td>{r.name}</td>
                    <td>{r.hostUsername}</td>
                    <td>{r.status}</td>
                    <td className="mono">
                      {r.playerCount}/{r.maxPlayers}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleCancelRoom(r.code)}
                      >
                        <XCircle size={13} /> Cancel room
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'audit' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Severity</th>
                  <th>Event</th>
                  <th>User</th>
                  <th>Room</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.auditLogs || []).map((log) => (
                  <tr key={log._id}>
                    <td style={{ fontSize: '0.78rem' }}>
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          log.severity === 'high'
                            ? 'badge-hard'
                            : log.severity === 'medium'
                            ? 'badge-medium'
                            : 'badge-neutral'
                        }`}
                      >
                        {log.severity}
                      </span>
                    </td>
                    <td className="mono">{log.eventType}</td>
                    <td>{log.username || '—'}</td>
                    <td className="mono">{log.roomCode || '—'}</td>
                    <td>{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'submissions' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Room</th>
                  <th>User</th>
                  <th>Lang</th>
                  <th>Verdict</th>
                  <th>Tests</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.recentSubmissions || []).map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontSize: '0.78rem' }}>
                      {new Date(s.submittedAt).toLocaleString()}
                    </td>
                    <td className="mono">{s.roomCode}</td>
                    <td>{s.username}</td>
                    <td className="mono">{s.language}</td>
                    <td>{s.verdict}</td>
                    <td className="mono">
                      {s.passedTests}/{s.totalTests}
                    </td>
                    <td className="mono">{s.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'users' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.username}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td className="mono">{u.stats?.rating ?? 1000}</td>
                    <td>{u.isSuspended ? 'Suspended' : 'Active'}</td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn-sm ${u.isSuspended ? 'btn-success' : 'btn-danger'}`}
                        onClick={() => handleToggleSuspend(u)}
                      >
                        {u.isSuspended ? 'Unsuspend' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'challenges' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Difficulty</th>
                  <th>Category</th>
                  <th>Test Cases</th>
                  <th>Limits</th>
                </tr>
              </thead>
              <tbody>
                {challenges.map((c) => (
                  <tr key={c._id}>
                    <td>{c.title}</td>
                    <td>
                      <span className={`badge badge-${c.difficulty}`}>{c.difficulty}</span>
                    </td>
                    <td>{c.category}</td>
                    <td className="mono">{c.testCases?.length || 0}</td>
                    <td className="mono">
                      {c.timeLimitMs}ms / {c.memoryLimitMb}MB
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
}
