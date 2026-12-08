import { CheckCircle2, Clock, Lock, XCircle } from 'lucide-react';

export function ResultDetailsCard({ result }) {
  if (!result) return null;
  const verdictPrefix = (result.verdict || '').split(' ')[0];

  return (
    <div>
      <div className={`verdict-banner verdict-${verdictPrefix}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {result.verdict === 'Accepted' ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
          <span>
            {result.verdict} {result.isRunOnly ? '(Sample Run)' : ''}
          </span>
        </div>
        <div className="mono" style={{ fontSize: '0.8rem', display: 'flex', gap: 12 }}>
          <span>
            {result.passedTests}/{result.totalTests} passed
          </span>
          <span>{result.executionTimeMs ?? 0}ms</span>
          {result.memoryUsedKb > 0 && (
            <span>{Math.round((result.memoryUsedKb / 1024) * 10) / 10}MB</span>
          )}
          {typeof result.score === 'number' && !result.isRunOnly && <span>{result.score} pts</span>}
        </div>
      </div>

      {result.errorMessage && (
        <div className="alert alert-error" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
          {result.errorMessage}
        </div>
      )}

      {result.testResults?.map((tc) => (
        <div key={tc.index} className={`testcase-row ${tc.passed ? 'passed' : 'failed'}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {tc.isHidden && <Lock size={12} />}
              Test Case #{tc.index} {tc.isHidden ? '(Hidden)' : ''}
            </strong>
            <span className="mono" style={{ color: tc.passed ? '#105E43' : '#932119' }}>
              {tc.status} ({tc.executionTimeMs}ms)
            </span>
          </div>

          {!tc.isHidden && (
            <div className="mono" style={{ color: 'var(--text-secondary)', fontSize: '0.76rem' }}>
              <div>Input: {tc.inputDisplay}</div>
              <div>Expected: {tc.expectedDisplay}</div>
              {tc.actualDisplay !== null && tc.actualDisplay !== undefined && (
                <div>Actual: {tc.actualDisplay}</div>
              )}
              {tc.stdout && <div style={{ color: '#7A4608' }}>Stdout: {tc.stdout}</div>}
              {tc.error && <div style={{ color: '#932119' }}>Error: {tc.error}</div>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function SubmissionsPanel({ submissions = [], onSelectCode }) {
  if (submissions.length === 0) {
    return (
      <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', paddingTop: 8 }}>
        No official submissions yet. Write your code and click <strong>Submit Solution</strong> to
        record your score!
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {submissions.map((sub) => {
        const isAccepted = sub.verdict === 'Accepted';
        return (
          <div
            key={sub.id}
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              borderLeft: `4px solid ${isAccepted ? '#14966a' : '#d64545'}`,
              borderRadius: 'var(--radius-sm)',
              padding: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  color: isAccepted ? '#105E43' : '#932119',
                }}
              >
                {sub.verdict}
              </span>
              <span className="badge badge-neutral mono">{sub.language}</span>
            </div>

            <div
              className="mono"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 10,
                marginTop: 6,
                fontSize: '0.76rem',
                color: 'var(--text-secondary)',
              }}
            >
              <span>
                Tests: {sub.passedTests}/{sub.totalTests}
              </span>
              <span>Score: {sub.score}</span>
              <span>Time: {sub.executionTimeMs}ms</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Clock size={11} />
                {new Date(sub.submittedAt).toLocaleTimeString()}
              </span>
            </div>

            {sub.code && onSelectCode && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ marginTop: 6, padding: '3px 8px' }}
                onClick={() => onSelectCode(sub.language, sub.code)}
              >
                Load Code into Editor
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
