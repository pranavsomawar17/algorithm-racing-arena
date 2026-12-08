import { env } from '../config/env.js';
import { scanCodeSecurity } from './securityScanner.js';
import { runInSubprocess } from './subprocessRunner.js';
import { runInDocker } from './dockerRunner.js';

export async function evaluateSolution({
  language,
  code,
  challenge,
  includeHidden = true,
}) {
  const security = scanCodeSecurity(language, code);
  if (!security.safe) {
    return {
      securityViolation: true,
      violations: security.violations,
      verdict: 'Runtime Error',
      passedTests: 0,
      totalTests: 0,
      visiblePassed: 0,
      visibleTotal: 0,
      hiddenPassed: 0,
      hiddenTotal: 0,
      executionTimeMs: 0,
      memoryUsedKb: 0,
      errorMessage: `Security policy violation: ${security.violations.join(', ')}`,
      testResults: [],
    };
  }

  const allCases = (challenge.testCases || []).map((tc, idx) => ({
    index: idx + 1,
    inputDisplay: tc.inputDisplay,
    expectedDisplay: tc.expectedDisplay,
    argsJson: tc.argsJson,
    expectedJson: tc.expectedJson,
    isHidden: Boolean(tc.isHidden),
    orderIndependent: Boolean(tc.orderIndependent),
  }));

  const selectedCases = includeHidden ? allCases : allCases.filter((tc) => !tc.isHidden);
  const functionName =
    language === 'python' ? challenge.functionName.python : challenge.functionName.javascript;
  const timeLimitMs = challenge.timeLimitMs || env.executionTimeoutMs;
  const memoryLimitMb = challenge.memoryLimitMb || env.executionMemoryMb;

  const isProduction = env.nodeEnv === 'production';
  if (isProduction && env.executionMode !== 'docker' && !env.restrictedContainerIsolated) {
    throw new Error(
      'Production code execution requires Docker isolation (EXECUTION_MODE=docker) or a properly restricted container environment.'
    );
  }

  const runner = env.executionMode === 'docker' ? runInDocker : runInSubprocess;
  const raw = await runner({
    language,
    code,
    functionName,
    testCases: selectedCases,
    timeLimitMs,
    memoryLimitMb,
  });

  const visibleCases = selectedCases.filter((tc) => !tc.isHidden);
  const hiddenCases = selectedCases.filter((tc) => tc.isHidden);

  if (raw.status !== 'OK') {
    const failedResults = selectedCases.map((tc) => ({
      index: tc.index,
      isHidden: tc.isHidden,
      passed: false,
      status: raw.status,
      inputDisplay: tc.isHidden ? null : tc.inputDisplay,
      expectedDisplay: tc.isHidden ? null : tc.expectedDisplay,
      actualDisplay: null,
      stdout: '',
      error: tc.isHidden ? raw.status : raw.error || raw.status,
      executionTimeMs: 0,
    }));

    return {
      securityViolation: false,
      verdict: raw.status,
      passedTests: 0,
      totalTests: selectedCases.length,
      visiblePassed: 0,
      visibleTotal: visibleCases.length,
      hiddenPassed: 0,
      hiddenTotal: hiddenCases.length,
      executionTimeMs: 0,
      memoryUsedKb: raw.memoryUsedKb || 0,
      errorMessage: raw.error || raw.status,
      testResults: failedResults,
    };
  }

  const caseByIndex = new Map(selectedCases.map((tc) => [tc.index, tc]));
  const normalizedResults = selectedCases.map((tc) => {
    const found = raw.results.find((r) => r.index === tc.index);
    const meta = caseByIndex.get(tc.index);
    if (!found) {
      return {
        index: tc.index,
        isHidden: tc.isHidden,
        passed: false,
        status: 'Runtime Error',
        inputDisplay: tc.isHidden ? null : meta.inputDisplay,
        expectedDisplay: tc.isHidden ? null : meta.expectedDisplay,
        actualDisplay: null,
        stdout: '',
        error: 'No execution result recorded',
        executionTimeMs: 0,
      };
    }

    return {
      index: tc.index,
      isHidden: tc.isHidden,
      passed: Boolean(found.passed),
      status: found.status,
      inputDisplay: tc.isHidden ? null : meta.inputDisplay,
      expectedDisplay: tc.isHidden ? null : meta.expectedDisplay,
      actualDisplay: tc.isHidden ? null : found.actualDisplay,
      stdout: tc.isHidden ? '' : found.stdout || '',
      error: found.error || '',
      executionTimeMs: found.executionTimeMs || 0,
    };
  });

  const passedTests = normalizedResults.filter((r) => r.passed).length;
  const visiblePassed = normalizedResults.filter((r) => !r.isHidden && r.passed).length;
  const hiddenPassed = normalizedResults.filter((r) => r.isHidden && r.passed).length;
  const totalExecMs =
    Math.round(normalizedResults.reduce((sum, r) => sum + (r.executionTimeMs || 0), 0) * 100) / 100;

  let verdict = 'Accepted';
  if (passedTests < selectedCases.length) {
    const firstFailure = normalizedResults.find((r) => !r.passed);
    verdict = firstFailure ? firstFailure.status : 'Wrong Answer';
  }

  const firstError = normalizedResults.find((r) => r.error)?.error || '';

  return {
    securityViolation: false,
    verdict,
    passedTests,
    totalTests: selectedCases.length,
    visiblePassed,
    visibleTotal: visibleCases.length,
    hiddenPassed,
    hiddenTotal: hiddenCases.length,
    executionTimeMs: totalExecMs,
    memoryUsedKb: raw.memoryUsedKb || 0,
    errorMessage: firstError,
    testResults: normalizedResults,
  };
}
