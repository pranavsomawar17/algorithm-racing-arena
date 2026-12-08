export function buildJsRunnerScript(nonce, functionName) {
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
      status: err instanceof SyntaxError ? 'Compilation Error' : 'Runtime Error',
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

export function buildPyRunnerScript(nonce, functionName, timeLimitMs, memoryLimitMb) {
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
    # Memory is enforced by the parent /proc/<pid>/status VmRSS watcher (and Docker --memory in docker mode),
    # because RLIMIT_DATA only caps brk() and does not restrict mmap() allocations on modern glibc Linux.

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
    except (SyntaxError, IndentationError, TabError) as exc:
        emit({
            'status': 'Compilation Error',
            'error': f'{type(exc).__name__}: {exc}',
            'results': [],
            'memoryUsedKb': resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
        })
        return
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

export function serializePayload(functionName, testCases) {
  return JSON.stringify({
    functionName,
    testCases: testCases.map((tc) => ({
      index: tc.index,
      args: JSON.parse(tc.argsJson),
      expected: JSON.parse(tc.expectedJson),
      isHidden: Boolean(tc.isHidden),
      orderIndependent: Boolean(tc.orderIndependent),
    })),
  });
}

export function sanitizeCompilerStderr(stderr, workDir) {
  if (!stderr) return 'Syntax or compilation error';
  return stderr
    .split(workDir)
    .join('')
    .replace(/\/work/g, '')
    .replace(/\/solution\.(js|cjs|py)/g, 'solution.$1')
    .trim()
    .slice(0, 1200);
}

export function parseExecutionOutcome(execRes, nonce, workDir, fallbackError = 'Execution terminated unexpectedly.') {
  if (execRes.memoryExceeded) {
    return {
      status: 'Memory Limit Exceeded',
      error: 'Execution exceeded the memory limit.',
      results: [],
      memoryUsedKb: execRes.peakRssKb || 0,
    };
  }
  if (execRes.timedOut) {
    return {
      status: 'Time Limit Exceeded',
      error: 'Execution timed out.',
      results: [],
      memoryUsedKb: execRes.peakRssKb || 0,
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
    execRes.code === 137 ||
    /MemoryError|out of memory|Allocation failed|JavaScript heap out of memory/i.test(
      execRes.stderr
    )
  ) {
    return {
      status: 'Memory Limit Exceeded',
      error: 'Memory limit exceeded during execution.',
      results: [],
      memoryUsedKb: execRes.peakRssKb || 0,
    };
  }

  return {
    status: 'Runtime Error',
    error: sanitizeCompilerStderr(execRes.stderr, workDir) || fallbackError,
    results: [],
    memoryUsedKb: execRes.peakRssKb || 0,
  };
}
