import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Plus, RefreshCw, Search, Trophy, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { roomsApi } from '../services/api';
import CreateRoomModal from '../components/CreateRoomModal';
import LoadingSpinner from '../components/LoadingSpinner';

export default function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const loadRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const data = await roomsApi.listPublic();
      setRooms(data.rooms || []);
    } catch (err) {
      setJoinError(err.message);
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
    refreshUser();
  }, [loadRooms, refreshUser]);

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    setJoinError('');
    setJoining(true);
    try {
      await roomsApi.join(code);
      navigate(`/room/${code}`);
    } catch (err) {
      setJoinError(err.message);
    } finally {
      setJoining(false);
    }
  };

  const handleJoinPublicRoom = async (code) => {
    setJoinError('');
    try {
      await roomsApi.join(code);
      navigate(`/room/${code}`);
    } catch (err) {
      setJoinError(err.message);
    }
  };

  const stats = user?.stats || {};
  const winRate =
    stats.competitionsPlayed > 0
      ? Math.round((stats.wins / stats.competitionsPlayed) * 100)
      : 0;

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '1.65rem' }}>Welcome back, {user?.username}</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Create a synchronized competition room or enter an active battle using a room code.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          <Plus size={17} /> Create competition room
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Arena Rating</div>
          <div className="stat-value" style={{ color: 'var(--theme-cerulean-deep)' }}>
            {stats.rating ?? 1000}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Races Played</div>
          <div className="stat-value">{stats.competitionsPlayed ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Victories</div>
          <div className="stat-value" style={{ color: 'var(--status-success-text)' }}>
            {stats.wins ?? 0}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Win Rate</div>
          <div className="stat-value" style={{ color: '#A64321' }}>
            {winRate}%
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 18,
          marginBottom: 20,
        }}
      >
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Search size={18} color="#245B85" /> Join room by code
            </h2>
          </div>

          {joinError && <div className="alert alert-error">{joinError}</div>}

          <form onSubmit={handleJoinByCode} style={{ display: 'flex', gap: 10 }}>
            <input
              className="input mono"
              placeholder="Enter 6-char room code (e.g. AR7K2P)"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              maxLength={10}
              required
              style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}
            />
            <button type="submit" className="btn btn-primary" disabled={joining}>
              {joining ? 'Joining...' : 'Join room'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Trophy size={18} color="#A64321" /> Recent competition history
            </h2>
          </div>

          {!user?.competitionHistory?.length ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              No completed races yet. Launch or join a room to record your first match.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Room</th>
                    <th>Challenge</th>
                    <th>Rank</th>
                    <th>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {user.competitionHistory.slice(0, 5).map((item, idx) => (
                    <tr key={`${item.roomCode}-${idx}`}>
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

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Users size={18} color="#105E43" /> Active public rooms
          </h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadRooms}
            disabled={loadingRooms}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {loadingRooms ? (
          <LoadingSpinner label="Scanning live competition rooms..." />
        ) : rooms.length === 0 ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              padding: '28px 16px',
              gap: 14,
            }}
          >
            <img
              src="/illustrations/empty.svg"
              alt="No open public rooms illustration"
              style={{ width: 200, maxWidth: '100%' }}
            />
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              No public rooms are open right now. Launch a room to invite challengers.
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowCreateModal(true)}
            >
              Launch new room
            </button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Room Name</th>
                  <th>Host</th>
                  <th>Difficulty</th>
                  <th>Category</th>
                  <th>Duration</th>
                  <th>Players</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room.code}>
                    <td className="mono" style={{ fontWeight: 700, color: 'var(--theme-cerulean-deep)' }}>
                      {room.code}
                    </td>
                    <td>{room.name}</td>
                    <td>{room.hostUsername}</td>
                    <td>
                      <span
                        className={`badge badge-${
                          room.challengeDifficulty === 'any' ? 'neutral' : room.challengeDifficulty
                        }`}
                      >
                        {room.challengeDifficulty}
                      </span>
                    </td>
                    <td>{room.challengeCategory}</td>
                    <td className="mono">
                      <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {Math.round(room.durationSeconds / 60)}m
                    </td>
                    <td className="mono">
                      {room.playerCount}/{room.maxPlayers}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          room.status === 'running'
                            ? 'badge-hard'
                            : room.status === 'ready'
                            ? 'badge-easy'
                            : 'badge-cyan'
                        }`}
                      >
                        {room.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleJoinPublicRoom(room.code)}
                      >
                        Join room
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          onCreated={(room) => {
            setShowCreateModal(false);
            navigate(`/room/${room.code}`);
          }}
        />
      )}
    </div>
  );
}
