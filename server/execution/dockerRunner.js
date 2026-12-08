import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

/**
 * Optional hardened Docker execution driver (enabled when EXECUTION_MODE=docker).
 * Runs user code inside an ephemeral, network-disabled, read-only, PID-limited container.
 */
export async function runInDocker({
  language,
  code,
  functionName,
  testCases,
  timeLimitMs,
  memoryLimitMb,
}) {
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'arena-docker-'));
  await fs.chmod(workDir, 0o755);
  const nonce = `__ARENA_${crypto.randomBytes(12).toString('hex')}__`;

  try {
    const payload = {
      functionName,
      testCases: testCases.map((tc) => ({
        index: tc.index,
        args: JSON.parse(tc.argsJson),
        expected: JSON.parse(tc.expectedJson),
        isHidden: Boolean(tc.isHidden),
        orderIndependent: Boolean(tc.orderIndependent),
      })),
    };
    await fs.writeFile(path.join(workDir, 'payload.json'), JSON.stringify(payload), 'utf8');

    const image = language === 'python' ? 'python:3.12-alpine' : 'node:22-alpine';
    const fileName = language === 'python' ? 'solution.py' : 'solution.cjs';
    const content =
      language === 'python'
        ? `${code}\n`
        : `'use strict';\n${code}\n;module.exports = typeof ${functionName} === 'function' ? ${functionName} : undefined;\n`;
    await fs.writeFile(path.join(workDir, fileName), content, 'utf8');

    const runnerScript =
      language === 'python'
        ? `import json, importlib.util, copy, time, io, contextlib
p = json.load(open('/work/payload.json'))
spec = importlib.util.spec_from_file_location('sol', '/work/solution.py')
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
fn = getattr(mod, ${JSON.stringify(functionName)}, None)
res = []
for tc in p['testCases']:
    buf = io.StringIO()
    t0 = time.perf_counter_ns()
    try:
        with contextlib.redirect_stdout(buf):
            act = fn(*copy.deepcopy(tc['args']))
        passed = act == tc['expected']
        res.append({'index': tc['index'], 'isHidden': tc['isHidden'], 'passed': passed, 'status': 'Accepted' if passed else 'Wrong Answer', 'actualDisplay': None if tc['isHidden'] else json.dumps(act), 'stdout': '' if tc['isHidden'] else buf.getvalue()[:1500], 'error': '', 'executionTimeMs': round((time.perf_counter_ns()-t0)/1e6, 2)})
    except Exception as e:
        res.append({'index': tc['index'], 'isHidden': tc['isHidden'], 'passed': False, 'status': 'Runtime Error', 'actualDisplay': None, 'stdout': '', 'error': '' if tc['isHidden'] else str(e), 'executionTimeMs': round((time.perf_counter_ns()-t0)/1e6, 2)})
print(${JSON.stringify(nonce)} + json.dumps({'status': 'OK', 'results': res, 'memoryUsedKb': 0}) + ${JSON.stringify(nonce)})`
        : `const fs = require('fs');
const p = JSON.parse(fs.readFileSync('/work/payload.json', 'utf8'));
const fn = require('/work/solution.cjs');
const res = [];
for (const tc of p.testCases) {
  const t0 = process.hrtime.bigint();
  try {
    const act = fn(...JSON.parse(JSON.stringify(tc.args)));
    const passed = JSON.stringify(act) === JSON.stringify(tc.expected);
    res.push({ index: tc.index, isHidden: tc.isHidden, passed, status: passed ? 'Accepted' : 'Wrong Answer', actualDisplay: tc.isHidden ? null : JSON.stringify(act), stdout: '', error: '', executionTimeMs: Math.round(Number(process.hrtime.bigint()-t0)/1e4)/100 });
  } catch (e) {
    res.push({ index: tc.index, isHidden: tc.isHidden, passed: false, status: 'Runtime Error', actualDisplay: null, stdout: '', error: tc.isHidden ? 'Runtime error' : String(e.message || e), executionTimeMs: Math.round(Number(process.hrtime.bigint()-t0)/1e4)/100 });
  }
}
process.stdout.write(${JSON.stringify(nonce)} + JSON.stringify({ status: 'OK', results: res, memoryUsedKb: Math.round(process.memoryUsage().rss/1024) }) + ${JSON.stringify(nonce)});`;

    await fs.writeFile(
      path.join(workDir, language === 'python' ? 'runner.py' : 'runner.cjs'),
      runnerScript,
      'utf8'
    );

    const dockerArgs = [
      'run',
      '--rm',
      '--network=none',
      `--memory=${memoryLimitMb}m`,
      `--memory-swap=${memoryLimitMb}m`,
      '--cpus=0.5',
      '--pids-limit=32',
      '--read-only',
      '-v',
      `${workDir}:/work:ro`,
      image,
      language === 'python' ? 'python3' : 'node',
      language === 'python' ? '/work/runner.py' : '/work/runner.cjs',
    ];

    const outcome = await new Promise((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;
      const proc = spawn('docker', dockerArgs, { stdio: ['ignore', 'pipe', 'pipe'] });
      const timer = setTimeout(() => {
        timedOut = true;
        proc.kill('SIGKILL');
      }, timeLimitMs + 3000);
      proc.stdout.on('data', (d) => (stdout += d.toString('utf8')));
      proc.stderr.on('data', (d) => (stderr += d.toString('utf8')));
      proc.on('close', (code) => {
        clearTimeout(timer);
        resolve({ code, stdout, stderr, timedOut });
      });
      proc.on('error', (err) => {
        clearTimeout(timer);
        resolve({ code: -1, stdout, stderr: err.message, timedOut: false });
      });
    });

    if (outcome.timedOut) {
      return { status: 'Time Limit Exceeded', error: 'Container execution timed out.', results: [], memoryUsedKb: 0 };
    }

    const s = outcome.stdout.indexOf(nonce);
    const e = outcome.stdout.lastIndexOf(nonce);
    if (s !== -1 && e > s) {
      return JSON.parse(outcome.stdout.slice(s + nonce.length, e));
    }

    return {
      status: 'Runtime Error',
      error: outcome.stderr.trim() || 'Docker container execution failed.',
      results: [],
      memoryUsedKb: 0,
    };
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
