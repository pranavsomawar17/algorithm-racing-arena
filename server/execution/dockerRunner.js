import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  buildJsRunnerScript,
  buildPyRunnerScript,
  parseExecutionOutcome,
  serializePayload,
} from './runnerScripts.js';

/**
 * Hardened Docker execution driver (required in production unless running inside
 * a dedicated restricted container environment).
 * Runs user code inside an ephemeral, network-disabled, read-only, non-root,
 * capability-dropped, PID-limited container with shared deep-equality test evaluation.
 */
export async function runInDocker({
  language,
  code,
  functionName,
  testCases,
  timeLimitMs,
  memoryLimitMb,
}) {
  if (language !== 'javascript' && language !== 'python') {
    return {
      status: 'Compilation Error',
      error: `Unsupported language: ${language}`,
      results: [],
      memoryUsedKb: 0,
    };
  }

  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'arena-docker-'));
  await fs.chmod(workDir, 0o755);
  const nonce = `__ARENA_${crypto.randomBytes(12).toString('hex')}__`;

  try {
    const payloadPath = path.join(workDir, 'payload.json');
    await fs.writeFile(payloadPath, serializePayload(functionName, testCases), 'utf8');
    await fs.chmod(payloadPath, 0o644);

    const image = language === 'python' ? 'python:3.12-alpine' : 'node:22-alpine';
    const solutionName = language === 'python' ? 'solution.py' : 'solution.cjs';
    const runnerName = language === 'python' ? 'runner.py' : 'runner.cjs';

    const solutionContent =
      language === 'python'
        ? `${code}\n`
        : `'use strict';\n${code}\n;module.exports = typeof ${functionName} === 'function' ? ${functionName} : undefined;\n`;
    const runnerContent =
      language === 'python'
        ? buildPyRunnerScript(nonce, functionName, timeLimitMs, memoryLimitMb)
        : buildJsRunnerScript(nonce, functionName);

    const solutionPath = path.join(workDir, solutionName);
    const runnerPath = path.join(workDir, runnerName);

    await fs.writeFile(solutionPath, solutionContent, 'utf8');
    await fs.writeFile(runnerPath, runnerContent, 'utf8');
    await fs.chmod(solutionPath, 0o644);
    await fs.chmod(runnerPath, 0o644);

    const containerCmd =
      language === 'python'
        ? ['python3', '-I', '-B', `/work/${runnerName}`]
        : [
            'node',
            '--permission',
            '--allow-fs-read=/work',
            `--max-old-space-size=${memoryLimitMb}`,
            `/work/${runnerName}`,
          ];

    const dockerArgs = [
      'run',
      '--rm',
      '--network=none',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges',
      '--user=65534:65534',
      `--memory=${memoryLimitMb}m`,
      `--memory-swap=${memoryLimitMb}m`,
      '--cpus=0.5',
      '--pids-limit=32',
      '--read-only',
      '-e',
      'HOME=/tmp',
      '-v',
      `${workDir}:/work:ro`,
      image,
      ...containerCmd,
    ];

    const outcome = await new Promise((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;
      const proc = spawn('docker', dockerArgs, {
        stdio: ['ignore', 'pipe', 'pipe'],
        shell: false,
      });
      const timer = setTimeout(() => {
        timedOut = true;
        proc.kill('SIGKILL');
      }, timeLimitMs + 3000);
      proc.stdout.on('data', (d) => {
        if (stdout.length < 512 * 1024) stdout += d.toString('utf8');
      });
      proc.stderr.on('data', (d) => {
        if (stderr.length < 128 * 1024) stderr += d.toString('utf8');
      });
      proc.on('close', (code) => {
        clearTimeout(timer);
        resolve({ code, stdout, stderr, timedOut, memoryExceeded: false, peakRssKb: 0 });
      });
      proc.on('error', (err) => {
        clearTimeout(timer);
        resolve({ code: -1, stdout, stderr: err.message, timedOut: false, memoryExceeded: false, peakRssKb: 0 });
      });
    });

    return parseExecutionOutcome(
      outcome,
      nonce,
      workDir,
      'Docker container execution failed.'
    );
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
