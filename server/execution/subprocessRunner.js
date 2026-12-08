import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {
  buildJsRunnerScript,
  buildPyRunnerScript,
  parseExecutionOutcome,
  sanitizeCompilerStderr,
  serializePayload,
} from './runnerScripts.js';

async function readProcRssKb(pid) {
  try {
    const status = await fs.readFile(`/proc/${pid}/status`, 'utf8');
    const match = status.match(/VmRSS:\s+(\d+)\s+kB/);
    return match ? Number.parseInt(match[1], 10) : 0;
  } catch {
    return 0;
  }
}

function spawnIsolated(command, args, { cwd, timeoutMs, memoryLimitMb }) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let memoryExceeded = false;
    let peakRssKb = 0;
    let settled = false;

    const child = spawn(command, args, {
      cwd,
      detached: true,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        PATH: '/usr/bin:/bin',
        HOME: cwd,
        TMPDIR: cwd,
        PYTHONDONTWRITEBYTECODE: '1',
        NODE_NO_WARNINGS: '1',
      },
    });

    const killGroup = () => {
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {
        try {
          child.kill('SIGKILL');
        } catch {
          // ignore
        }
      }
    };

    const timer = setTimeout(() => {
      timedOut = true;
      killGroup();
    }, timeoutMs);

    const memLimitKb = memoryLimitMb * 1024;
    const memWatcher = setInterval(async () => {
      if (!child.pid) return;
      const rssKb = await readProcRssKb(child.pid);
      if (rssKb > peakRssKb) peakRssKb = rssKb;
      if (rssKb > memLimitKb && !memoryExceeded) {
        memoryExceeded = true;
        killGroup();
      }
    }, 25);

    child.stdout.on('data', (chunk) => {
      if (stdout.length < 512 * 1024) stdout += chunk.toString('utf8');
    });

    child.stderr.on('data', (chunk) => {
      if (stderr.length < 128 * 1024) stderr += chunk.toString('utf8');
    });

    const finish = (code, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearInterval(memWatcher);
      resolve({ code, signal, stdout, stderr, timedOut, memoryExceeded, peakRssKb });
    };

    child.on('error', (err) => {
      stderr += err.message;
      finish(-1, null);
    });
    child.on('close', finish);
  });
}

export async function runInSubprocess({
  language,
  code,
  functionName,
  testCases,
  timeLimitMs,
  memoryLimitMb,
}) {
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'arena-exec-'));
  await fs.chmod(workDir, 0o700);
  const nonce = `__ARENA_${crypto.randomBytes(12).toString('hex')}__`;

  try {
    await fs.writeFile(
      path.join(workDir, 'payload.json'),
      serializePayload(functionName, testCases),
      'utf8'
    );

    if (language === 'javascript') {
      const checkFile = path.join(workDir, 'check.js');
      await fs.writeFile(checkFile, `${code}\n`, 'utf8');
      const syntaxCheck = await spawnIsolated(
        process.execPath,
        ['--check', checkFile],
        { cwd: workDir, timeoutMs: 2000, memoryLimitMb }
      );
      if (syntaxCheck.code !== 0) {
        return {
          status: 'Compilation Error',
          error: sanitizeCompilerStderr(syntaxCheck.stderr, workDir),
          results: [],
          memoryUsedKb: syntaxCheck.peakRssKb,
        };
      }

      const wrappedSolution = `'use strict';\n${code}\n;module.exports = typeof ${functionName} === 'function' ? ${functionName} : undefined;\n`;
      await fs.writeFile(path.join(workDir, 'solution.cjs'), wrappedSolution, 'utf8');
      await fs.writeFile(
        path.join(workDir, 'runner.cjs'),
        buildJsRunnerScript(nonce, functionName),
        'utf8'
      );

      const execRes = await spawnIsolated(
        process.execPath,
        [
          '--permission',
          `--allow-fs-read=${workDir}`,
          `--max-old-space-size=${memoryLimitMb}`,
          path.join(workDir, 'runner.cjs'),
        ],
        { cwd: workDir, timeoutMs: timeLimitMs, memoryLimitMb }
      );

      return parseExecutionOutcome(execRes, nonce, workDir);
    }

    if (language === 'python') {
      const solFile = path.join(workDir, 'solution.py');
      await fs.writeFile(solFile, `${code}\n`, 'utf8');
      const syntaxCheck = await spawnIsolated(
        'python3',
        ['-I', '-m', 'py_compile', solFile],
        { cwd: workDir, timeoutMs: 2000, memoryLimitMb }
      );
      if (syntaxCheck.code !== 0) {
        return {
          status: 'Compilation Error',
          error: sanitizeCompilerStderr(syntaxCheck.stderr, workDir),
          results: [],
          memoryUsedKb: syntaxCheck.peakRssKb,
        };
      }

      await fs.writeFile(
        path.join(workDir, 'runner.py'),
        buildPyRunnerScript(nonce, functionName, timeLimitMs, memoryLimitMb),
        'utf8'
      );

      const execRes = await spawnIsolated(
        'python3',
        ['-I', path.join(workDir, 'runner.py')],
        { cwd: workDir, timeoutMs: timeLimitMs, memoryLimitMb }
      );

      return parseExecutionOutcome(execRes, nonce, workDir);
    }

    return {
      status: 'Compilation Error',
      error: `Unsupported language: ${language}`,
      results: [],
      memoryUsedKb: 0,
    };
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
