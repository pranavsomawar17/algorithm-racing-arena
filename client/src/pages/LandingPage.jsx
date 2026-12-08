import { Link, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isDemoMode } from '../demo/demoConfig';

export default function LandingPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const demo = isDemoMode();

  const handleLaunchDemo = async () => {
    await login({ emailOrUsername: 'CodyzaRacer', password: 'demo-password' });
    navigate('/dashboard');
  };

  return (
    <div>
      <section className="horizon-hero">
        <div>
          <span className="codyza-pill">
            <Sparkles size={13} color="#245B85" /> Powered by Codyza
          </span>
          <h1 className="hero-title">Compete. Code. Conquer.</h1>
          <p className="hero-lead">
            Join synchronized multiplayer rooms, solve identical algorithmic challenges in
            JavaScript or Python, and race an authoritative server countdown while your solutions
            execute in isolated sandboxes.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 26 }}>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary btn-lg">
                Enter Arena Dashboard
              </Link>
            ) : demo ? (
              <>
                <button type="button" className="btn btn-primary btn-lg" onClick={handleLaunchDemo}>
                  Launch Interactive Demo
                </button>
                <Link to="/register" className="btn btn-secondary btn-lg">
                  Create Racer Handle
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary btn-lg">
                  Create Free Account
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg">
                  Sign in to Race
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="hero-art-frame">
          <img
            src="/illustrations/outer-space.svg"
            alt="Rocket launching past orbital rings"
            className="hero-illustration"
          />

          <div className="telemetry-strip">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="badge badge-cyan mono">Room AR7K2P</span>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                Two Sum Velocity
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ color: 'var(--status-success-text)', fontWeight: 700 }}>
                #1 AlgoSprinter (5/5)
              </span>
              <span className="mono" style={{ fontWeight: 700, color: 'var(--theme-cerulean-deep)' }}>
                08:42
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="sequence-band" aria-label="How a competition unfolds">
        <div className="sequence-step">
          <div className="sequence-num">01</div>
          <h3>Enter a synchronized lobby</h3>
          <p>
            Host a public or private room with a shareable six-character code, set the race
            duration and difficulty, and wait for challengers to mark ready.
          </p>
        </div>

        <div className="sequence-step">
          <div className="sequence-num">02</div>
          <h3>Solve against a single server clock</h3>
          <p>
            When the host triggers launch, all connected participants receive the exact same
            algorithmic challenge and write solutions in Monaco Editor.
          </p>
        </div>

        <div className="sequence-step">
          <div className="sequence-num">03</div>
          <h3>Climb the live leaderboard</h3>
          <p>
            Every submission runs inside an isolated sandbox against public and hidden test suites,
            updating rankings and tie-breakers across all screens immediately.
          </p>
        </div>
      </section>

      <section className="showcase-split">
        <div className="showcase-panel">
          <div>
            <h2 style={{ margin: '0 0 10px', fontSize: '1.25rem', color: 'var(--text-primary)' }}>
              Isolated Sandbox Execution
            </h2>
            <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Submitted JavaScript and Python solutions never run inside the application server. Each
              evaluation executes in an isolated process with strict CPU, memory, and timeout caps,
              keeping hidden test suites strictly server-side.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="badge badge-cyan">JavaScript &amp; Python 3</span>
              <span className="badge badge-violet">Memory &amp; Time Limits</span>
            </div>
          </div>
          <img
            src="/illustrations/programming.svg"
            alt="Developer writing algorithm code on dual monitors"
          />
        </div>

        <div className="showcase-panel">
          <div>
            <h2 style={{ margin: '0 0 10px', fontSize: '1.25rem', color: 'var(--text-primary)' }}>
              Resilient Reconnection &amp; Anti-Cheat
            </h2>
            <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Unexpected socket drops are detected and announced cleanly. Reconnecting restores your
              room seat, remaining authoritative countdown, and complete submission history alongside
              cooldown rate limiting and audit logging.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="badge badge-easy">Auto State Sync</span>
              <span className="badge badge-neutral">Audit Telemetry</span>
            </div>
          </div>
          <img
            src="/illustrations/real-time-sync.svg"
            alt="Synchronized multiplayer devices staying connected in real time"
          />
        </div>
      </section>
    </div>
  );
}
