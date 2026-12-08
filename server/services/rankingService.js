export function computeSubmissionScore({
  passedTests,
  totalTests,
  elapsedSinceStartMs,
  durationSeconds,
}) {
  if (!totalTests || passedTests <= 0) return 0;
  const passRatio = Math.min(1, passedTests / totalTests);
  const baseScore = Math.round(passRatio * 800);

  if (passedTests < totalTests) {
    return baseScore;
  }

  const durationMs = Math.max(1000, durationSeconds * 1000);
  const clampedElapsed = Math.max(0, Math.min(durationMs, elapsedSinceStartMs || 0));
  const speedRatio = 1 - clampedElapsed / durationMs;
  const speedBonus = Math.round(speedRatio * 200);
  return baseScore + speedBonus;
}

export function sortLeaderboard(participants = []) {
  const sorted = [...participants].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (Boolean(b.accepted) !== Boolean(a.accepted)) {
      return Number(Boolean(b.accepted)) - Number(Boolean(a.accepted));
    }
    if (b.passedTests !== a.passedTests) return b.passedTests - a.passedTests;

    if (a.accepted && b.accepted) {
      const aComp = a.completionTimeMs ?? Number.MAX_SAFE_INTEGER;
      const bComp = b.completionTimeMs ?? Number.MAX_SAFE_INTEGER;
      if (aComp !== bComp) return aComp - bComp;
    }

    const aBest = a.bestSubmissionAt ? new Date(a.bestSubmissionAt).getTime() : Number.MAX_SAFE_INTEGER;
    const bBest = b.bestSubmissionAt ? new Date(b.bestSubmissionAt).getTime() : Number.MAX_SAFE_INTEGER;
    if (aBest !== bBest) return aBest - bBest;

    const aJoined = a.joinedAt ? new Date(a.joinedAt).getTime() : 0;
    const bJoined = b.joinedAt ? new Date(b.joinedAt).getTime() : 0;
    if (aJoined !== bJoined) return aJoined - bJoined;

    return String(a.username).localeCompare(String(b.username));
  });

  return sorted.map((p, idx) => ({
    userId: p.userId.toString(),
    username: p.username,
    avatarColor: p.avatarColor || '#06b6d4',
    rank: idx + 1,
    score: p.score || 0,
    passedTests: p.passedTests || 0,
    totalTests: p.totalTests || 0,
    accepted: Boolean(p.accepted),
    completionTimeMs: p.completionTimeMs ?? null,
    submissionCount: p.submissionCount || 0,
    connectionStatus: p.connectionStatus || 'connected',
    isReady: Boolean(p.isReady),
  }));
}
