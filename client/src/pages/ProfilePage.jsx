import { useState } from 'react';
import { Save, Trophy, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const COLORS = ['#F4BAA3', '#A6C8E2', '#619DC6', '#78CCA9', '#E6B56A', '#D8B4E2'];

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [bio, setBio] = useState(user?.bio || '');
  const [preferredLanguage, setPreferredLanguage] = useState(
    user?.preferredLanguage || 'javascript'
  );
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || '#F4BAA3');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      await updateProfile({ bio, preferredLanguage, avatarColor });
      setMsg('Changes saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const stats = user?.stats || {};

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <User size={18} color="#245B85" /> Player Profile
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <div
            className="avatar-circle"
            style={{ background: avatarColor, width: 52, height: 52, fontSize: '1.1rem' }}
          >
            {user?.username?.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{user?.username}</div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{user?.email}</div>
          </div>
        </div>

        {msg && <div className="alert alert-success">{msg}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label">Avatar accent color</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAvatarColor(c)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: c,
                    border: avatarColor === c ? '3px solid #132334' : '2px solid transparent',
                    cursor: 'pointer',
                  }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-lang">
              Preferred coding language
            </label>
            <select
              id="prof-lang"
              className="select"
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
            >
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-bio">
              Developer bio
            </label>
            <textarea
              id="prof-bio"
              className="textarea"
              rows={3}
              maxLength={280}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell fellow racers about your favorite algorithms..."
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save changes'}
          </button>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Trophy size={18} color="#A64321" /> Performance Telemetry
          </h2>
        </div>

        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
          <div className="stat-card">
            <div className="stat-label">Rating</div>
            <div className="stat-value" style={{ color: 'var(--theme-cerulean-deep)' }}>
              {stats.rating ?? 1000}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Best Rank</div>
            <div className="stat-value" style={{ color: '#A64321' }}>
              {stats.bestRank ? `#${stats.bestRank}` : '—'}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Wins / Losses</div>
            <div className="stat-value">
              {stats.wins ?? 0} / {stats.losses ?? 0}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Accepted / Total Subs</div>
            <div className="stat-value">
              {stats.acceptedSubmissions ?? 0} / {stats.totalSubmissions ?? 0}
            </div>
          </div>
        </div>

        <h3 style={{ fontSize: '0.95rem', marginBottom: 10 }}>Match Log</h3>
        {!user?.competitionHistory?.length ? (
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
            No completed competitions recorded yet.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Room</th>
                  <th>Challenge</th>
                  <th>Rank</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {user.competitionHistory.map((item, idx) => (
                  <tr key={idx}>
                    <td style={{ fontSize: '0.78rem' }}>
                      {new Date(item.completedAt).toLocaleDateString()}
                    </td>
                    <td className="mono">{item.roomCode}</td>
                    <td>{item.challengeTitle}</td>
                    <td className="mono">
                      #{item.rank}/{item.totalPlayers}
                    </td>
                    <td className="mono" style={{ color: 'var(--theme-cerulean-deep)', fontWeight: 700 }}>
                      {item.score}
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
