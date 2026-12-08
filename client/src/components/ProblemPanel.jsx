import { Clock, Cpu, Lock } from 'lucide-react';

export default function ProblemPanel({ challenge }) {
  if (!challenge) {
    return (
      <div className="loading-center">
        <span>Challenge will appear once the competition starts.</span>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <span className={`badge badge-${challenge.difficulty}`}>
          {challenge.difficulty.toUpperCase()}
        </span>
        <span className="badge badge-violet">{challenge.category}</span>
        <span className="badge badge-neutral">
          <Clock size={12} /> {challenge.timeLimitMs}ms
        </span>
        <span className="badge badge-neutral">
          <Cpu size={12} /> {challenge.memoryLimitMb}MB
        </span>
      </div>

      <h2 style={{ margin: '6px 0 12px', fontSize: '1.25rem' }}>{challenge.title}</h2>

      <div style={{ color: 'var(--text-primary)', fontSize: '0.92rem', whiteSpace: 'pre-line' }}>
        {challenge.description}
      </div>

      <div className="problem-section-title">Input / Output Format</div>
      <div className="example-box">
        <div>
          <strong>Input:</strong> {challenge.inputFormat}
        </div>
        <div style={{ marginTop: 4 }}>
          <strong>Output:</strong> {challenge.outputFormat}
        </div>
      </div>

      {challenge.examples?.length > 0 && (
        <>
          <div className="problem-section-title">Examples</div>
          {challenge.examples.map((ex, i) => (
            <div key={i} className="example-box">
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Input:</span> {ex.input}
              </div>
              <div style={{ marginTop: 4 }}>
                <span style={{ color: 'var(--accent-emerald)' }}>Output:</span> {ex.output}
              </div>
              {ex.explanation && (
                <div style={{ marginTop: 4, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                  {ex.explanation}
                </div>
              )}
            </div>
          ))}
        </>
      )}

      {challenge.constraints?.length > 0 && (
        <>
          <div className="problem-section-title">Constraints</div>
          <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
            {challenge.constraints.map((c, idx) => (
              <li key={idx} style={{ marginBottom: 4 }}>
                <code>{c}</code>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="problem-section-title">Test Suite Coverage</div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
        <span className="badge badge-cyan">{challenge.visibleTestCasesCount} Public Tests</span>
        <span className="badge badge-neutral">
          <Lock size={11} /> {challenge.hiddenTestCasesCount} Hidden Tests (Server-Only)
        </span>
      </div>
    </div>
  );
}
