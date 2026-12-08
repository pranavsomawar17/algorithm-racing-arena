import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Crown,
  FileText,
  History,
  LogOut,
  Play,
  ShieldAlert,
  Sparkles,
  Trophy,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { roomsApi } from '../services/api';
import { emitWithAck, getSocket, subscribeSocketStatus } from '../socket/socketClient';
import { formatCountdown, useSynchronizedTimer } from '../hooks/useSynchronizedTimer';
import CodeEditor from '../components/CodeEditor';
import ProblemPanel from '../components/ProblemPanel';
import LeaderboardPanel from '../components/LeaderboardPanel';
import SubmissionsPanel, { ResultDetailsCard } from '../components/SubmissionsPanel';
import LoadingSpinner from '../components/LoadingSpinner';

export default function RoomPage() {
  const { code } = useParams();
  const roomCode = (code || '').toUpperCase();
  const navigate = useNavigate();
  const { user, token, refreshUser } = useAuth();

  const [room, setRoom] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const [language, setLanguage] = useState(user?.preferredLanguage || 'javascript');
  const [editorCode, setEditorCode] = useState('');
  const [fontSize, setFontSize] = useState(14);
  const [latestResult, setLatestResult] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [leftTab, setLeftTab] = useState('problem');
  const [mobileSection, setMobileSection] = useState('editor');
  const [socketStatus, setSocketStatus] = useState('disconnected');
  const [showWinnerModal, setShowWinnerModal] = useState(false);

  const displayMs = useSynchronizedTimer(room?.status, room?.remainingMs || 0);

  const loadDraftOrStarter = useCallback(
    (lang, challenge) => {
      if (!challenge) return;
      const draftKey = `arena_draft_${roomCode}_${lang}`;
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft !== null) {
        setEditorCode(savedDraft);
      } else {
        setEditorCode(challenge.starterCode?.[lang] || '');
      }
    },
    [roomCode]
  );

  useEffect(() => {
    const unsubStatus = subscribeSocketStatus(setSocketStatus);
    const socket = getSocket(token);
    if (!socket) {
      setError('Authentication session missing');
      setLoading(false);
      return unsubStatus;
    }

    let active = true;

    const joinViaSocket = async () => {
      try {
        const res = await emitWithAck(socket, 'room:join', { roomCode });
        if (!active) return;
        setRoom(res.room);
        setSubmissions(res.submissions || []);
        setError('');
        if (res.room?.challenge) {
          loadDraftOrStarter(language, res.room.challenge);
        }
      } catch (err) {
        if (!active) return;
        setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    const handleRoomUpdate = (updatedRoom) => {
      if (updatedRoom?.code !== roomCode) return;
      setRoom(updatedRoom);
    };

    const handleCompetitionStart = (startedRoom) => {
      if (startedRoom?.code !== roomCode) return;
      setRoom(startedRoom);
      setActionMsg('Race has started! Good luck.');
      if (startedRoom.challenge) {
        loadDraftOrStarter(language, startedRoom.challenge);
      }
    };

    const handleTimer = (timerPayload) => {
      if (timerPayload?.roomCode !== roomCode) return;
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              status: timerPayload.status || prev.status,
              remainingMs: timerPayload.remainingMs,
            }
          : prev
      );
    };

    const handleCompetitionEnd = (endedRoom) => {
      if (endedRoom?.code !== roomCode) return;
      setRoom(endedRoom);
      setShowWinnerModal(true);
      refreshUser();
    };

    const handleLeaderboardUpdate = (payload) => {
      if (payload?.roomCode !== roomCode) return;
      setRoom((prev) =>
        prev ? { ...prev, leaderboard: payload.leaderboard, participants: payload.leaderboard } : prev
      );
    };

    const handleSubmissionResult = (payload) => {
      if (payload?.roomCode !== roomCode || !payload.submission) return;
      setLatestResult(payload.submission);
      if (!payload.submission.isRunOnly) {
        setSubmissions((prev) => {
          const exists = prev.some((s) => s.id === payload.submission.id);
          return exists ? prev : [payload.submission, ...prev];
        });
      }
    };

    const handleReconnectEvent = (payload) => {
      if (payload?.roomCode !== roomCode) return;
      if (payload.username && payload.username !== user?.username) {
        setActionMsg(`${payload.username} reconnected to the room`);
      }
    };

    const handleDisconnectEvent = (payload) => {
      if (payload?.roomCode !== roomCode) return;
      if (payload.username && payload.username !== user?.username) {
        setActionMsg(`${payload.username} disconnected`);
      }
    };

    const handleSocketConnect = async () => {
      try {
        const res = await emitWithAck(socket, 'player:reconnect', { roomCode });
        if (!active) return;
        setRoom(res.room);
        setSubmissions(res.submissions || []);
        setError('');
      } catch {
        // fallback handled by joinViaSocket on mount
      }
    };

    socket.on('room:update', handleRoomUpdate);
    socket.on('competition:start', handleCompetitionStart);
    socket.on('competition:timer', handleTimer);
    socket.on('competition:end', handleCompetitionEnd);
    socket.on('leaderboard:update', handleLeaderboardUpdate);
    socket.on('submission:result', handleSubmissionResult);
    socket.on('player:reconnect', handleReconnectEvent);
    socket.on('player:disconnect', handleDisconnectEvent);
    socket.on('connect', handleSocketConnect);

    joinViaSocket();

    return () => {
      active = false;
      unsubStatus();
      socket.off('room:update', handleRoomUpdate);
      socket.off('competition:start', handleCompetitionStart);
      socket.off('competition:timer', handleTimer);
      socket.off('competition:end', handleCompetitionEnd);
      socket.off('leaderboard:update', handleLeaderboardUpdate);
      socket.off('submission:result', handleSubmissionResult);
      socket.off('player:reconnect', handleReconnectEvent);
      socket.off('player:disconnect', handleDisconnectEvent);
      socket.off('connect', handleSocketConnect);
    };
  }, [roomCode, token]);

  useEffect(() => {
    if (room?.challenge && !editorCode) {
      loadDraftOrStarter(language, room.challenge);
    }
  }, [room?.challenge, language, editorCode, loadDraftOrStarter]);

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    if (room?.challenge) {
      loadDraftOrStarter(nextLang, room.challenge);
    }
  };

  const handleCodeChange = (nextCode) => {
    setEditorCode(nextCode);
    localStorage.setItem(`arena_draft_${roomCode}_${language}`, nextCode);
  };

  const handleResetCode = () => {
    if (!room?.challenge) return;
    const starter = room.challenge.starterCode?.[language] || '';
    setEditorCode(starter);
    localStorage.setItem(`arena_draft_${roomCode}_${language}`, starter);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleToggleReady = async () => {
    setError('');
    const socket = getSocket(token);
    const me = room?.participants?.find((p) => p.userId === user?.id);
    const nextReady = !(me?.isReady);
    try {
      const res = await emitWithAck(socket, 'player:ready', {
        roomCode,
        isReady: nextReady,
      });
      setRoom(res.room);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStartCompetition = async () => {
    setError('');
    const socket = getSocket(token);
    try {
      const res = await emitWithAck(socket, 'competition:start', { roomCode });
      setRoom(res.room);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancelCompetition = async () => {
    setError('');
    const socket = getSocket(token);
    try {
      const res = await emitWithAck(socket, 'competition:cancel', { roomCode });
      setRoom(res.room);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLeaveRoom = async () => {
    try {
      const socket = getSocket(token);
      if (socket?.connected) {
        await emitWithAck(socket, 'room:leave', { roomCode });
      } else {
        await roomsApi.leave(roomCode);
      }
    } catch {
      // navigate away regardless
    }
    navigate('/dashboard');
  };

  const handleRunTests = async () => {
    setError('');
    setIsRunning(true);
    try {
      const socket = getSocket(token);
      const res = await emitWithAck(
        socket,
        'submission:create',
        { roomCode, language, code: editorCode, isRunOnly: true },
        20000
      );
      setLatestResult(res.submission);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitSolution = async () => {
    setError('');
    setIsSubmitting(true);
    try {
      const socket = getSocket(token);
      const res = await emitWithAck(
        socket,
        'submission:create',
        { roomCode, language, code: editorCode, isRunOnly: false },
        20000
      );
      setLatestResult(res.submission);
      setSubmissions((prev) => {
        const exists = prev.some((s) => s.id === res.submission.id);
        return exists ? prev : [res.submission, ...prev];
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label={`Connecting to room ${roomCode}...`} />;
  }

  if (!room) {
    return (
      <div className="card" style={{ maxWidth: 520, margin: '40px auto', textAlign: 'center' }}>
        <AlertTriangle size={34} color="#932119" style={{ marginBottom: 10 }} />
        <h2 style={{ margin: '0 0 8px' }}>Unable to enter room {roomCode}</h2>
        <p style={{ color: 'var(--text-secondary)' }}>{error || 'Room does not exist.'}</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/dashboard')}>
          Return to Dashboard
        </button>
      </div>
    );
  }

  const isHost = room.hostId === user?.id;
  const me = room.participants?.find((p) => p.userId === user?.id);
  const isLobby = ['waiting', 'ready', 'starting'].includes(room.status);
  const timerSeverity =
    room.status === 'running'
      ? displayMs <= 20000
        ? 'critical'
        : displayMs <= 60000
        ? 'warning'
        : ''
      : '';

  return (
    <div>
      {room.status === 'starting' && (
        <div className="countdown-overlay">
          <span className="codyza-pill">
            <Sparkles size={13} /> Powered by Codyza
          </span>
          <div style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Synchronizing all participants
          </div>
          <div className="countdown-number">{Math.max(1, Math.ceil(displayMs / 1000))}</div>
          <div style={{ color: 'var(--text-secondary)' }}>Prepare your solution</div>
        </div>
      )}

      {/* Top Competition HUD */}
      <div className="arena-hud">
        <div className="arena-hud-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '1.04rem', color: 'var(--text-primary)' }}>
              {room.name}
            </strong>
            <span className="badge badge-cyan mono">#{room.code}</span>
            <span
              className={`badge ${
                room.status === 'running'
                  ? 'badge-easy'
                  : room.status === 'completed'
                  ? 'badge-violet'
                  : room.status === 'cancelled'
                  ? 'badge-hard'
                  : 'badge-medium'
              }`}
            >
              {room.status}
            </span>
            <span className="codyza-pill">
              <Sparkles size={12} /> Powered by Codyza
            </span>
          </div>
        </div>

        <div className="arena-hud-right">
          <span className={`conn-pill ${socketStatus}`}>
            <span className="conn-dot" />
            {socketStatus === 'connected' ? 'Synced' : socketStatus}
          </span>

          <div className={`timer-display ${timerSeverity}`} aria-label="Competition countdown timer">
            <Clock size={18} />
            <span>{formatCountdown(displayMs)}</span>
          </div>

          {isHost && room.status === 'running' && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleCancelCompetition}
            >
              End / Cancel
            </button>
          )}

          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLeaveRoom}>
            <LogOut size={14} /> Leave
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {actionMsg && !error && <div className="alert alert-info">{actionMsg}</div>}

      {isLobby ? (
        <div className="lobby-grid">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Users size={18} color="#245B85" /> Multiplayer Lobby ({room.participants.length}/
                {room.maxPlayers})
              </h2>
              <div className="room-code-box">
                <span>{room.code}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleCopyCode}
                  title="Copy room code"
                >
                  {copied ? <Check size={16} color="#105E43" /> : <Copy size={16} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
              {room.participants.map((p) => (
                <div key={p.userId} className="participant-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      className="avatar-circle"
                      style={{ background: p.avatarColor || '#F4BAA3' }}
                    >
                      {p.username.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{p.username}</span>
                        {p.userId === room.hostId && (
                          <span className="badge badge-medium">
                            <Crown size={11} /> Host
                          </span>
                        )}
                        {p.userId === user?.id && <span className="badge badge-cyan">You</span>}
                      </div>
                      <div
                        style={{
                          fontSize: '0.78rem',
                          color: 'var(--text-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        {p.connectionStatus === 'connected' ? (
                          <>
                            <Wifi size={12} color="#105E43" /> Connected
                          </>
                        ) : (
                          <>
                            <WifiOff size={12} color="#932119" /> Disconnected
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className={`badge ${p.isReady ? 'badge-easy' : 'badge-neutral'}`}>
                      {p.isReady ? 'Ready' : 'Not ready'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                className={`btn ${me?.isReady ? 'btn-secondary' : 'btn-success'}`}
                onClick={handleToggleReady}
              >
                <CheckCircle2 size={16} />
                {me?.isReady ? 'Mark not ready' : 'Mark ready'}
              </button>

              {isHost && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleStartCompetition}
                  disabled={room.status === 'starting'}
                >
                  <Play size={16} /> Start competition
                </button>
              )}

              {isHost && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleCancelCompetition}
                >
                  Cancel room
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  marginBottom: 14,
                }}
              >
                <h3 className="card-title">Race Configuration</h3>
                <img
                  src="/illustrations/real-time-sync.svg"
                  alt="Synchronized lobby status"
                  style={{ width: 68, height: 'auto' }}
                />
              </div>

              <div style={{ display: 'grid', gap: 10, fontSize: '0.88rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Visibility</span>
                  <strong style={{ textTransform: 'capitalize' }}>{room.visibility}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Challenge difficulty</span>
                  <span className={`badge badge-${room.challengePreview?.difficulty || 'medium'}`}>
                    {room.challengePreview?.difficulty || room.difficulty}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Category</span>
                  <strong>{room.challengePreview?.category || room.category}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Duration</span>
                  <strong className="mono">{Math.round(room.durationSeconds / 60)} minutes</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Late joins</span>
                  <strong>{room.allowLateJoin ? 'Allowed' : 'Disabled'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Total test suite</span>
                  <strong className="mono">{room.challengePreview?.totalTestCases || '—'} cases</strong>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Room Activity Feed</h3>
              </div>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  maxHeight: 220,
                  overflowY: 'auto',
                }}
              >
                {(room.events || [])
                  .slice()
                  .reverse()
                  .map((ev, i) => (
                    <div
                      key={i}
                      style={{
                        fontSize: '0.82rem',
                        color: 'var(--text-secondary)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <span>{ev.message}</span>
                      <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {new Date(ev.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div>
          {(room.status === 'completed' || room.status === 'cancelled') && (
            <div
              className="alert alert-info"
              style={{
                justifyContent: 'space-between',
                alignItems: 'center',
                borderColor: 'var(--border-accent)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Trophy size={20} color="#A64321" />
                <div>
                  <strong>
                    {room.status === 'cancelled'
                      ? 'Competition Cancelled'
                      : room.winnerUsername
                      ? `Competition Completed — Winner: ${room.winnerUsername}`
                      : 'Competition Completed — Time Expired'}
                  </strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Final rankings and submission history are locked.
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowWinnerModal(true)}
              >
                View Podium Results
              </button>
            </div>
          )}

          <div className="mobile-arena-switcher">
            <button
              type="button"
              className={`pane-tab ${mobileSection === 'problem' ? 'active' : ''}`}
              onClick={() => setMobileSection('problem')}
            >
              <FileText size={14} /> Problem
            </button>
            <button
              type="button"
              className={`pane-tab ${mobileSection === 'editor' ? 'active' : ''}`}
              onClick={() => setMobileSection('editor')}
            >
              <Code2 size={14} /> Code Editor
            </button>
            <button
              type="button"
              className={`pane-tab ${mobileSection === 'leaderboard' ? 'active' : ''}`}
              onClick={() => setMobileSection('leaderboard')}
            >
              <Trophy size={14} /> Leaderboard
            </button>
            <button
              type="button"
              className={`pane-tab ${mobileSection === 'submissions' ? 'active' : ''}`}
              onClick={() => {
                setMobileSection('submissions');
                setLeftTab('submissions');
              }}
            >
              <History size={14} /> Submissions ({submissions.length})
            </button>
          </div>

          <div className="arena-grid">
            <div
              className={`arena-pane ${
                mobileSection !== 'problem' && mobileSection !== 'submissions'
                  ? 'mobile-hidden'
                  : ''
              }`}
            >
              <div className="pane-tabs">
                <button
                  type="button"
                  className={`pane-tab ${leftTab === 'problem' ? 'active' : ''}`}
                  onClick={() => setLeftTab('problem')}
                >
                  <FileText size={14} /> Problem
                </button>
                <button
                  type="button"
                  className={`pane-tab ${leftTab === 'submissions' ? 'active' : ''}`}
                  onClick={() => setLeftTab('submissions')}
                >
                  <History size={14} /> History ({submissions.length})
                </button>
                <button
                  type="button"
                  className={`pane-tab ${leftTab === 'events' ? 'active' : ''}`}
                  onClick={() => setLeftTab('events')}
                >
                  <ShieldAlert size={14} /> Feed
                </button>
              </div>

              <div className="pane-body">
                {leftTab === 'problem' && <ProblemPanel challenge={room.challenge} />}
                {leftTab === 'submissions' && (
                  <SubmissionsPanel
                    submissions={submissions}
                    onSelectCode={(lang, savedCode) => {
                      setLanguage(lang);
                      setEditorCode(savedCode);
                      setMobileSection('editor');
                    }}
                  />
                )}
                {leftTab === 'events' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(room.events || [])
                      .slice()
                      .reverse()
                      .map((ev, i) => (
                        <div
                          key={i}
                          style={{
                            padding: '8px 10px',
                            background: 'var(--bg-primary)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.82rem',
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: 8,
                          }}
                        >
                          <span>{ev.message}</span>
                          <span className="mono" style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                            {new Date(ev.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>

            <div className={`arena-pane ${mobileSection !== 'editor' ? 'mobile-hidden' : ''}`}>
              <CodeEditor
                language={language}
                onLanguageChange={handleLanguageChange}
                code={editorCode}
                onChange={handleCodeChange}
                onReset={handleResetCode}
                onRunTests={handleRunTests}
                onSubmit={handleSubmitSolution}
                isRunning={isRunning}
                isSubmitting={isSubmitting}
                disabled={room.status !== 'running'}
                fontSize={fontSize}
                onFontSizeChange={setFontSize}
              />

              {latestResult && (
                <div className="editor-results-drawer">
                  <ResultDetailsCard result={latestResult} />
                </div>
              )}
            </div>

            <div className={`arena-pane ${mobileSection !== 'leaderboard' ? 'mobile-hidden' : ''}`}>
              <div className="pane-tabs" style={{ justifyContent: 'space-between' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontWeight: 700,
                    fontSize: '0.85rem',
                  }}
                >
                  <Trophy size={15} color="#A64321" /> Live Leaderboard
                </span>
                <span className="badge badge-neutral mono">
                  {room.leaderboard?.length || 0} Racers
                </span>
              </div>
              <div className="pane-body">
                <LeaderboardPanel
                  leaderboard={room.leaderboard || []}
                  currentUserId={user?.id}
                  hostId={room.hostId}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {showWinnerModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Competition Results">
          <div className="modal-card">
            <div style={{ textAlign: 'center', marginBottom: 18 }}>
              <img
                src="/illustrations/finish-line.svg"
                alt="Competition finish line celebration"
                style={{ width: 140, height: 'auto', marginBottom: 10 }}
              />
              <h2 style={{ margin: '0 0 6px' }}>
                {room.status === 'cancelled'
                  ? 'Competition Cancelled'
                  : room.winnerUsername
                  ? `Winner: ${room.winnerUsername}`
                  : 'Time Expired'}
              </h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                Room #{room.code} — {room.challenge?.title}
              </p>
            </div>

            <div style={{ marginBottom: 18 }}>
              <LeaderboardPanel
                leaderboard={room.leaderboard || []}
                currentUserId={user?.id}
                hostId={room.hostId}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span className="codyza-pill">Powered by Codyza</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowWinnerModal(false)}
                >
                  Inspect Code
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => navigate('/dashboard')}
                >
                  Back to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
