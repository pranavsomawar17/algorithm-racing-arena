import { useState } from 'react';
import { X } from 'lucide-react';
import { roomsApi } from '../services/api';

const CATEGORIES = [
  'any',
  'Arrays',
  'Strings',
  'Sorting',
  'Searching',
  'Recursion',
  'Dynamic Programming',
  'Graph Algorithms',
  'Trees',
  'Mathematics',
  'Greedy Algorithms',
];

export default function CreateRoomModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    name: 'Algorithm Blitz Arena',
    visibility: 'public',
    difficulty: 'any',
    category: 'any',
    durationSeconds: 600,
    maxPlayers: 8,
    allowLateJoin: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await roomsApi.create(form);
      onCreated(data.room);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Create Room">
      <div className="modal-card">
        <div className="card-header">
          <h3 className="card-title">Create Competition Room</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="room-name">
              Room Name
            </label>
            <input
              id="room-name"
              className="input"
              required
              minLength={3}
              maxLength={60}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="room-diff">
                Difficulty
              </label>
              <select
                id="room-diff"
                className="select"
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              >
                <option value="any">Any Difficulty</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="room-cat">
                Category
              </label>
              <select
                id="room-cat"
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === 'any' ? 'Any Category' : c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="room-duration">
                Competition Duration
              </label>
              <select
                id="room-duration"
                className="select"
                value={form.durationSeconds}
                onChange={(e) => setForm({ ...form, durationSeconds: Number(e.target.value) })}
              >
                <option value={180}>3 Minutes (Blitz)</option>
                <option value={300}>5 Minutes</option>
                <option value={600}>10 Minutes</option>
                <option value={900}>15 Minutes</option>
                <option value={1200}>20 Minutes</option>
                <option value={1800}>30 Minutes</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="room-capacity">
                Max Players (2-20)
              </label>
              <input
                id="room-capacity"
                type="number"
                className="input"
                min={2}
                max={20}
                value={form.maxPlayers}
                onChange={(e) => setForm({ ...form, maxPlayers: Number(e.target.value) })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="room-visibility">
                Visibility
              </label>
              <select
                id="room-visibility"
                className="select"
                value={form.visibility}
                onChange={(e) => setForm({ ...form, visibility: e.target.value })}
              >
                <option value="public">Public (Listed on Dashboard)</option>
                <option value="private">Private (Code Invite Only)</option>
              </select>
            </div>

            <div className="form-group" style={{ justifyContent: 'flex-end' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', paddingBottom: 10 }}>
                <input
                  type="checkbox"
                  checked={form.allowLateJoin}
                  onChange={(e) => setForm({ ...form, allowLateJoin: e.target.checked })}
                />
                <span style={{ fontSize: '0.86rem' }}>Allow late joins mid-race</span>
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating Room...' : 'Create & Enter Lobby'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
