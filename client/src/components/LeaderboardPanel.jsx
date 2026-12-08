import { CheckCircle2, Crown, Wifi, WifiOff } from 'lucide-react';

function formatSolveTime(ms) {
  if (ms === null || ms === undefined) return '—';
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function LeaderboardPanel({ leaderboard = [], currentUserId, hostId }) {
  return (
    <div>
      {leaderboard.length === 0 ? (
        <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
          Waiting for racers...
        </div>
      ) : (
        leaderboard.map((player) => {
          const isMe = player.userId === currentUserId;
          const isHost = player.userId === hostId;
          return (
            <div
              key={player.userId}
              className={`leaderboard-row ${isMe ? 'is-me' : ''} ${
                player.accepted ? 'is-accepted' : ''
              }`}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <div className={`rank-badge ${player.rank <= 3 ? `rank-${player.rank}` : ''}`}>
                  #{player.rank}
                </div>
                <div
                  className="avatar-circle"
                  style={{ background: player.avatarColor || '#F4BAA3' }}
                >
                  {player.username.slice(0, 2).toUpperCase()}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span>{player.username}</span>
                    {isHost && <Crown size={13} color="#A64321" title="Host" />}
                    {isMe && (
                      <span style={{ fontSize: '0.7rem', color: 'var(--theme-cerulean-deep)' }}>
                        (You)
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span>
                      {player.passedTests}/{player.totalTests || '?'} tests
                    </span>
                    {player.accepted && (
                      <span
                        style={{
                          color: 'var(--status-success-text)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                        }}
                      >
                        <CheckCircle2 size={11} />
                        {formatSolveTime(player.completionTimeMs)}
                      </span>
                    )}
                    {player.connectionStatus === 'connected' ? (
                      <Wifi size={11} color="#105E43" title="Connected" />
                    ) : (
                      <WifiOff size={11} color="#932119" title="Disconnected" />
                    )}
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div
                  className="mono"
                  style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--theme-cerulean-deep)' }}
                >
                  {player.score}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>PTS</div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
