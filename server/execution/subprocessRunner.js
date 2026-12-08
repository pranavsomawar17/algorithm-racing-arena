import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

function buildJsRunnerScript(nonce, functionName) {
  return `'use strict';
const fs = require('node:fs');
const path = require('node:path');

const NONCE = ${JSON.stringify(nonce)};
const FN_NAME = ${JSON.stringify(functionName)};

function canonicalSortValue(val) {
  if (Array.isArray(val)) {
    return val.map(canonicalSortValue).sort((a, b) => {
      const sa = JSON.stringify(a);
      const sb = JSON.stringify(b);
      return sa < sb ? -1 : sa > sb ? 1 : 0;
    });
  }
  if (val && typeof val === 'object') {
    const out = {};
    for (const key of Object.keys(val).sort()) {
      out[key] = canonicalSortValue(val[key]);
    }
    return out;
  }
  return val;
}

function deepEqual(a, b, orderIndependent = false) {
  if (orderIndependent && Array.isArray(a) && Array.isArray(b)) {
    return deepEqual(canonicalSortValue(a), canonicalSortValue(b), false);
  }
  if (Object.is(a, b)) return true;
  if (a === 0 && b === 0) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i], false)) return false;
    }
    return true;
  }
  if (typeof a === 'object') {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    for (const k of keysA) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
      if (!deepEqual(a[k], b[k], false)) return false;
    }
    return true;
  }
  return false;
}

function formatVal(v) {
  if (v === undefined) return 'undefined';
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

function main() {
  const payload = JSON.parse(fs.readFileSync(path.join(__dirname, 'payload.json'), 'utf8'));
  let userFn;
  try {
    userFn = require(path.join(__dirname, 'solution.cjs'));
  } catch (err) {
    const out = {
      status: 'Runtime Error',
      error: err && err.message ? err.message : String(err),
      results: [],
      memoryUsedKb: Math.round(process.memoryUsage().rss / 1024),
    };
    process.stdout.write(NONCE + JSON.stringify(out) + NONCE);
    return;
  }

  if (typeof userFn !== 'function') {
    const out = {
      status: 'Compilation Error',
      error: 'Expected function "' + FN_NAME + '" to be defined.',
      results: [],
      memoryUsedKb: Math.round(process.memoryUsage().rss / 1024),
    };
    process.stdout.write(NONCE + JSON.stringify(out) + NONCE);
    return;
  }

  const origLog = console.log;
  const origInfo = console.info;
  const origWarn = console.warn;
  const origError = console.error;
  const results = [];

  for (const tc of payload.testCases) {
    const logs = [];
    const capture = (...args) => {
      if (logs.join('\\n').length < 1500) {
        logs.push(args.map((x) => (typeof x === 'string' ? x : formatVal(x))).join(' '));
      }
    };
    console.log = capture;
    console.info = capture;
    console.warn = capture;
    console.error = capture;

    const clonedArgs = JSON.parse(JSON.stringify(tc.args));
    const start = process.hrtime.bigint();
    let actual;
    let errMsg = '';
    let status = 'Accepted';

    try {
      actual = userFn(...clonedArgs);
    } catch (err) {
      status = 'Runtime Error';
      errMsg = err && err.message ? err.message : String(err);
    }

    const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;

    console.log = origLog;
    console.info = origInfo;
    console.warn = origWarn;
    console.error = origError;

    let passed = false;
    if (status === 'Accepted') {
      passed = deepEqual(actual, tc.expected, Boolean(tc.orderIndependent));
      if (!passed) {
        status = 'Wrong Answer';
      }
    }

    results.push({
      index: tc.index,
      isHidden: Boolean(tc.isHidden),
      passed,
      status,
      actualDisplay: tc.isHidden ? null : formatVal(actual),
      stdout: tc.isHidden ? '' : logs.join('\\n').slice(0, 1500),
      error: tc.isHidden ? (errMsg ? 'Runtime error on hidden test case' : '') : errMsg,
      executionTimeMs: Math.round(elapsedMs * 100) / 100,
    });
  }

  const out = {
    status: 'OK',
    results,
    memoryUsedKb: Math.round(process.memoryUsage().rss / 1024),
  };
  process.stdout.write(NONCE + JSON.stringify(out) + NONCE);
}

main();
`;
}

function buildPyRunnerScript(nonce, functionName, timeLimitMs, memoryLimitMb) {
  const cpuSeconds = Math.max(2, Math.ceil(timeLimitMs / 1000) + 1);
  return `import contextlib
import copy
import importlib.util
import io
import json
import os
import resource
import sys
import time

NONCE = ${JSON.stringify(nonce)}
FN_NAME = ${JSON.stringify(functionName)}
CPU_LIMIT_SEC = ${cpuSeconds}
MEMORY_LIMIT_MB = ${memoryLimitMb}

def canonical_sort(val):
    if isinstance(val, list):
        mapped = [canonical_sort(v) for v in val]
        mapped.sort(key=lambda x: json.dumps(x, sort_keys=True))
        return mapped
    if isinstance(val, dict):
        return {k: canonical_sort(val[k]) for k in sorted(val.keys())}
    return val

def deep_equal(a, b, order_independent=False):
    if order_independent and isinstance(a, list) and isinstance(b, list):
        return deep_equal(canonical_sort(a), canonical_sort(b), False)
    if type(a) is bool or type(b) is bool:
        return type(a) is type(b) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return a == b
    if type(a) is not type(b):
        return False
    if isinstance(a, list):
        return len(a) == len(b) and all(deep_equal(x, y, False) for x, y in zip(a, b))
    if isinstance(a, dict):
        return a.keys() == b.keys() and all(deep_equal(a[k], b[k], False) for k in a)
    return a == b

def format_val(v):
    try:
        return json.dumps(v)
    except Exception:
        return repr(v)

def apply_limits():
    try:
        resource.setrlimit(resource.RLIMIT_CPU, (CPU_LIMIT_SEC, CPU_LIMIT_SEC))
    except Exception:
        pass
    try:
        resource.setrlimit(resource.RLIMIT_FSIZE, (0, 0))
    except Exception:
        pass
    try:
        resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    except Exception:
        pass
    try:
        data_bytes = MEMORY_LIMIT_MB * 1024 * 1024
        resource.setrlimit(resource.RLIMIT_DATA, (data_bytes, data_bytes))
    except Exception:
        pass

def emit(obj):
    sys.__stdout__.write(NONCE + json.dumps(obj) + NONCE)
    sys.__stdout__.flush()

def main():
    work_dir = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(work_dir, 'payload.json'), 'r', encoding='utf-8') as f:
        payload = json.load(f)

    apply_limits()

    try:
        spec = importlib.util.spec_from_file_location('user_solution', os.path.join(work_dir, 'solution.py'))
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
    except MemoryError:
        emit({
            'status': 'Memory Limit Exceeded',
            'error': 'Memory limit exceeded during module initialization.',
            'results': [],
            'memoryUsedKb': resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
        })
        return
    except Exception as exc:
        emit({
            'status': 'Runtime Error',
            'error': f'{type(exc).__name__}: {exc}',
            'results': [],
            'memoryUsedKb': resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
        })
        return

    user_fn = getattr(module, FN_NAME, None)
    if not callable(user_fn):
        emit({
            'status': 'Compilation Error',
            'error': f'Expected function "{FN_NAME}" to be defined.',
            'results': [],
            'memoryUsedKb': resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
        })
        return

    results = []
    for tc in payload['testCases']:
        buf = io.StringIO()
        args = copy.deepcopy(tc['args'])
        actual = None
        err_msg = ''
        status = 'Accepted'
        start_ns = time.perf_counter_ns()
        try:
            with contextlib.redirect_stdout(buf):
                actual = user_fn(*args)
        except MemoryError:
            status = 'Memory Limit Exceeded'
            err_msg = 'Memory limit exceeded'
        except Exception as exc:
            status = 'Runtime Error'
            err_msg = f'{type(exc).__name__}: {exc}'
        elapsed_ms = (time.perf_counter_ns() - start_ns) / 1e6

        passed = False
        if status == 'Accepted':
            passed = deep_equal(actual, tc['expected'], bool(tc.get('orderIndependent', False)))
            if not passed:
                status = 'Wrong Answer'

        is_hidden = bool(tc.get('isHidden', False))
        results.append({
            'index': tc['index'],
            'isHidden': is_hidden,
            'passed': passed,
            'status': status,
            'actualDisplay': None if is_hidden else format_val(actual),
            'stdout': '' if is_hidden else buf.getvalue()[:1500],
            'error': ('Runtime error on hidden test case' if err_msg else '') if is_hidden else err_msg,
            'executionTimeMs': round(elapsed_ms, 2),
        })
        if status == 'Memory Limit Exceeded':
            break

    emit({
        'status': 'OK',
        'results': results,
        'memoryUsedKb': resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
    })

if __name__ == '__main__':
    main()
`;
}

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

function sanitizeCompilerStderr(stderr, workDir) {
  if (!stderr) return 'Syntax or compilation error';
  return stderr
    .split(workDir)
    .join('')
    .replace(/\/solution\.(js|cjs|py)/g, 'solution.$1')
    .trim()
    .slice(0, 1200);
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

function parseExecutionOutcome(execRes, nonce, workDir) {
  if (execRes.memoryExceeded) {
    return {
      status: 'Memory Limit Exceeded',
      error: 'Execution exceeded the memory limit.',
      results: [],
      memoryUsedKb: execRes.peakRssKb,
    };
  }
  if (execRes.timedOut) {
    return {
      status: 'Time Limit Exceeded',
      error: 'Execution timed out.',
      results: [],
      memoryUsedKb: execRes.peakRssKb,
    };
  }

  const startIdx = execRes.stdout.indexOf(nonce);
  const endIdx = execRes.stdout.lastIndexOf(nonce);
  if (startIdx !== -1 && endIdx > startIdx) {
    const jsonRaw = execRes.stdout.slice(startIdx + nonce.length, endIdx);
    try {
      const parsed = JSON.parse(jsonRaw);
      parsed.memoryUsedKb = Math.max(parsed.memoryUsedKb || 0, execRes.peakRssKb || 0);
      return parsed;
    } catch {
      // fall through to runtime error handling
    }
  }

  if (
    /MemoryError|out of memory|Allocation failed|JavaScript heap out of memory/i.test(
      execRes.stderr
    )
  ) {
    return {
      status: 'Memory Limit Exceeded',
      error: 'Memory limit exceeded during execution.',
      results: [],
      memoryUsedKb: execRes.peakRssKb,
    };
  }

  return {
    status: 'Runtime Error',
    error: sanitizeCompilerStderr(execRes.stderr, workDir) || 'Execution terminated unexpectedly.',
    results: [],
    memoryUsedKb: execRes.peakRssKb,
  };
}
