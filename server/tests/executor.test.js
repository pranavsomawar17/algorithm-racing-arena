import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DEFAULT_CHALLENGES } from '../utils/seedChallenges.js';
import { evaluateSolution } from '../execution/executor.js';
import { runInDocker } from '../execution/dockerRunner.js';
import { env } from '../config/env.js';

const REFERENCE_SOLUTIONS = {
  'two-sum': {
    javascript: `function twoSum(nums, target) {
      const seen = new Map();
      for (let i = 0; i < nums.length; i++) {
        const diff = target - nums[i];
        if (seen.has(diff)) return [seen.get(diff), i];
        seen.set(nums[i], i);
      }
      return [];
    }`,
    python: `def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []`,
  },
  'valid-parentheses': {
    javascript: `function isValidBrackets(s) {
      const stack = [];
      const pairs = { ')': '(', ']': '[', '}': '{' };
      for (const ch of s) {
        if (ch === '(' || ch === '[' || ch === '{') stack.push(ch);
        else if (stack.pop() !== pairs[ch]) return false;
      }
      return stack.length === 0;
    }`,
    python: `def is_valid_brackets(s):
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    for ch in s:
        if ch in '([{':
            stack.append(ch)
        elif not stack or stack.pop() != pairs.get(ch):
            return False
    return len(stack) == 0`,
  },
  'count-primes': {
    javascript: `function countPrimes(n) {
      if (n <= 2) return 0;
      const sieve = new Uint8Array(n);
      sieve.fill(1);
      sieve[0] = 0;
      sieve[1] = 0;
      for (let i = 2; i * i < n; i++) {
        if (sieve[i]) {
          for (let j = i * i; j < n; j += i) sieve[j] = 0;
        }
      }
      let count = 0;
      for (let i = 2; i < n; i++) if (sieve[i]) count++;
      return count;
    }`,
    python: `def count_primes(n):
    if n <= 2:
        return 0
    sieve = [1] * n
    sieve[0] = sieve[1] = 0
    for i in range(2, int(n ** 0.5) + 1):
        if sieve[i]:
            sieve[i*i:n:i] = [0] * len(sieve[i*i:n:i])
    return sum(sieve)`,
  },
  'search-rotated-array': {
    javascript: `function searchRotated(nums, target) {
      let l = 0, r = nums.length - 1;
      while (l <= r) {
        const m = (l + r) >> 1;
        if (nums[m] === target) return m;
        if (nums[l] <= nums[m]) {
          if (nums[l] <= target && target < nums[m]) r = m - 1;
          else l = m + 1;
        } else {
          if (nums[m] < target && target <= nums[r]) l = m + 1;
          else r = m - 1;
        }
      }
      return -1;
    }`,
    python: `def search_rotated(nums, target):
    l, r = 0, len(nums) - 1
    while l <= r:
        m = (l + r) // 2
        if nums[m] == target:
            return m
        if nums[l] <= nums[m]:
            if nums[l] <= target < nums[m]:
                r = m - 1
            else:
                l = m + 1
        else:
            if nums[m] < target <= nums[r]:
                l = m + 1
            else:
                r = m - 1
    return -1`,
  },
  'merge-intervals': {
    javascript: `function mergeIntervals(intervals) {
      if (!intervals.length) return [];
      const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
      const res = [sorted[0]];
      for (let i = 1; i < sorted.length; i++) {
        const last = res[res.length - 1];
        if (sorted[i][0] <= last[1]) last[1] = Math.max(last[1], sorted[i][1]);
        else res.push(sorted[i]);
      }
      return res;
    }`,
    python: `def merge_intervals(intervals):
    if not intervals:
        return []
    intervals.sort(key=lambda x: x[0])
    res = [intervals[0]]
    for start, end in intervals[1:]:
        if start <= res[-1][1]:
            res[-1][1] = max(res[-1][1], end)
        else:
            res.append([start, end])
    return res`,
  },
  'coin-change': {
    javascript: `function coinChange(coins, amount) {
      const dp = new Array(amount + 1).fill(amount + 1);
      dp[0] = 0;
      for (let a = 1; a <= amount; a++) {
        for (const c of coins) {
          if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
        }
      }
      return dp[amount] <= amount ? dp[amount] : -1;
    }`,
    python: `def coin_change(coins, amount):
    dp = [amount + 1] * (amount + 1)
    dp[0] = 0
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                dp[a] = min(dp[a], dp[a - c] + 1)
    return dp[amount] if dp[amount] <= amount else -1`,
  },
  'generate-parentheses': {
    javascript: `function generateParentheses(n) {
      const res = [];
      function bt(s, o, c) {
        if (s.length === 2 * n) { res.push(s); return; }
        if (o < n) bt(s + '(', o + 1, c);
        if (c < o) bt(s + ')', o, c + 1);
      }
      bt('', 0, 0);
      return res;
    }`,
    python: `def generate_parentheses(n):
    res = []
    def bt(s, o, c):
        if len(s) == 2 * n:
            res.append(s)
            return
        if o < n:
            bt(s + '(', o + 1, c)
        if c < o:
            bt(s + ')', o, c + 1)
    bt('', 0, 0)
    return res`,
  },
  'level-order-traversal': {
    javascript: `function levelOrder(treeArray) {
      if (!treeArray || !treeArray.length || treeArray[0] === null) return [];
      const root = { val: treeArray[0], left: null, right: null };
      const qBuild = [root];
      let i = 1;
      while (qBuild.length && i < treeArray.length) {
        const node = qBuild.shift();
        if (i < treeArray.length && treeArray[i] !== null) {
          node.left = { val: treeArray[i], left: null, right: null };
          qBuild.push(node.left);
        }
        i++;
        if (i < treeArray.length && treeArray[i] !== null) {
          node.right = { val: treeArray[i], left: null, right: null };
          qBuild.push(node.right);
        }
        i++;
      }
      const res = [];
      const q = [root];
      while (q.length) {
        const len = q.length;
        const lvl = [];
        for (let k = 0; k < len; k++) {
          const cur = q.shift();
          lvl.push(cur.val);
          if (cur.left) q.push(cur.left);
          if (cur.right) q.push(cur.right);
        }
        res.push(lvl);
      }
      return res;
    }`,
    python: `from collections import deque

def level_order(tree_array):
    if not tree_array or tree_array[0] is None:
        return []
    nodes = [None if v is None else {'val': v, 'left': None, 'right': None} for v in tree_array]
    q = deque([nodes[0]])
    i = 1
    while q and i < len(nodes):
        cur = q.popleft()
        if i < len(nodes) and nodes[i] is not None:
            cur['left'] = nodes[i]
            q.append(nodes[i])
        i += 1
        if i < len(nodes) and nodes[i] is not None:
            cur['right'] = nodes[i]
            q.append(nodes[i])
        i += 1
    res = []
    bfs = deque([nodes[0]])
    while bfs:
        lvl = []
        for _ in range(len(bfs)):
            cur = bfs.popleft()
            lvl.append(cur['val'])
            if cur['left']: bfs.append(cur['left'])
            if cur['right']: bfs.append(cur['right'])
        res.append(lvl)
    return res`,
  },
  'jump-game': {
    javascript: `function canJump(nums) {
      let maxReach = 0;
      for (let i = 0; i < nums.length; i++) {
        if (i > maxReach) return false;
        maxReach = Math.max(maxReach, i + nums[i]);
      }
      return true;
    }`,
    python: `def can_jump(nums):
    reach = 0
    for i, x in enumerate(nums):
        if i > reach:
            return False
        reach = max(reach, i + x)
    return True`,
  },
  'network-delay-time': {
    javascript: `function networkDelay(times, n, k) {
      const adj = Array.from({ length: n + 1 }, () => []);
      for (const [u, v, w] of times) adj[u].push([v, w]);
      const dist = new Array(n + 1).fill(Infinity);
      dist[k] = 0;
      const pq = [[0, k]];
      while (pq.length) {
        pq.sort((a, b) => a[0] - b[0]);
        const [d, u] = pq.shift();
        if (d > dist[u]) continue;
        for (const [v, w] of adj[u]) {
          if (d + w < dist[v]) {
            dist[v] = d + w;
            pq.push([dist[v], v]);
          }
        }
      }
      let ans = 0;
      for (let i = 1; i <= n; i++) {
        if (dist[i] === Infinity) return -1;
        ans = Math.max(ans, dist[i]);
      }
      return ans;
    }`,
    python: `import heapq

def network_delay(times, n, k):
    adj = [[] for _ in range(n + 1)]
    for u, v, w in times:
        adj[u].append((v, w))
    dist = [float('inf')] * (n + 1)
    dist[k] = 0
    pq = [(0, k)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(pq, (dist[v], v))
    ans = max(dist[1:])
    return -1 if ans == float('inf') else ans`,
  },
};

test('All 10 seeded challenges pass reference JS and Python solutions across visible + hidden tests', async () => {
  for (const ch of DEFAULT_CHALLENGES) {
    const refs = REFERENCE_SOLUTIONS[ch.slug];
    assert.ok(refs, `Missing reference solution for ${ch.slug}`);

    const jsRes = await evaluateSolution({
      language: 'javascript',
      code: refs.javascript,
      challenge: ch,
      includeHidden: true,
    });
    assert.equal(jsRes.verdict, 'Accepted', `${ch.slug} JS failed: ${jsRes.errorMessage}`);
    assert.equal(jsRes.passedTests, ch.testCases.length);

    const pyRes = await evaluateSolution({
      language: 'python',
      code: refs.python,
      challenge: ch,
      includeHidden: true,
    });
    assert.equal(pyRes.verdict, 'Accepted', `${ch.slug} Python failed: ${pyRes.errorMessage}`);
    assert.equal(pyRes.passedTests, ch.testCases.length);
  }
});

test('Isolated execution catches Compilation Error, Wrong Answer, TLE, Security Violations, and masks hidden tests', async () => {
  const twoSum = DEFAULT_CHALLENGES.find((c) => c.slug === 'two-sum');

  const ceRes = await evaluateSolution({
    language: 'javascript',
    code: 'function twoSum(nums, target) { return [0, ; }',
    challenge: twoSum,
    includeHidden: true,
  });
  assert.equal(ceRes.verdict, 'Compilation Error');

  const waRes = await evaluateSolution({
    language: 'python',
    code: 'def two_sum(nums, target):\n    return [99, 99]',
    challenge: twoSum,
    includeHidden: true,
  });
  assert.equal(waRes.verdict, 'Wrong Answer');
  assert.equal(waRes.passedTests, 0);
  const hiddenRow = waRes.testResults.find((r) => r.isHidden);
  assert.ok(hiddenRow);
  assert.equal(hiddenRow.inputDisplay, null);
  assert.equal(hiddenRow.expectedDisplay, null);
  assert.equal(hiddenRow.actualDisplay, null);

  const tleChallenge = { ...twoSum, timeLimitMs: 500 };
  const tleRes = await evaluateSolution({
    language: 'javascript',
    code: 'function twoSum(nums, target) { while (true) {} }',
    challenge: tleChallenge,
    includeHidden: false,
  });
  assert.equal(tleRes.verdict, 'Time Limit Exceeded');

  const secJs = await evaluateSolution({
    language: 'javascript',
    code: 'const fs = require("fs"); function twoSum() { return fs.readFileSync("/etc/passwd"); }',
    challenge: twoSum,
    includeHidden: true,
  });
  assert.equal(secJs.securityViolation, true);

  const secPy = await evaluateSolution({
    language: 'python',
    code: 'import os\ndef two_sum(n, t):\n    return os.listdir("/")',
    challenge: twoSum,
    includeHidden: true,
  });
  assert.equal(secPy.securityViolation, true);

  const mleChallenge = { ...twoSum, memoryLimitMb: 64, timeLimitMs: 3000 };
  const mleRes = await evaluateSolution({
    language: 'python',
    code: 'def two_sum(nums, target):\n    data = [bytearray(1024 * 1024) for _ in range(256)]\n    return [0, 1]',
    challenge: mleChallenge,
    includeHidden: false,
  });
  assert.equal(mleRes.verdict, 'Memory Limit Exceeded');
});

test('runInDocker uses deep equality and canonical sorting for order-independent tests in JS and Python', async () => {
  const shimDir = await fs.mkdtemp(path.join(os.tmpdir(), 'arena-docker-shim-'));
  const origPath = process.env.PATH;

  // Fake `docker` CLI shim verifying hardened flags and executing mounted /work/runner.* locally
  const shimScript = `#!/usr/bin/env node
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const args = process.argv.slice(2);
if (args[0] !== 'run') process.exit(2);
for (const reqFlag of ['--network=none', '--cap-drop=ALL', '--security-opt=no-new-privileges', '--read-only', '--pids-limit=32']) {
  if (!args.includes(reqFlag)) {
    console.error('Missing required container flag:', reqFlag);
    process.exit(3);
  }
}
const volIdx = args.indexOf('-v');
const mountSpec = args[volIdx + 1];
const hostDir = mountSpec.split(':')[0];
const imgIdx = args.findIndex((a) => a.endsWith('-alpine'));
const cmdArgs = args.slice(imgIdx + 1);
const runtime = cmdArgs[0] === 'node' ? process.execPath : cmdArgs[0];
const mappedArgs = cmdArgs.slice(1).map((a) => a.replaceAll('/work', hostDir));
const r = spawnSync(runtime, mappedArgs, { stdio: 'inherit' });
process.exit(r.status ?? 1);
`;

  try {
    const dockerShimPath = path.join(shimDir, 'docker');
    await fs.writeFile(dockerShimPath, shimScript, 'utf8');
    await fs.chmod(dockerShimPath, 0o755);
    process.env.PATH = `${shimDir}:${origPath}`;

    const orderTestCases = [
      {
        index: 1,
        argsJson: JSON.stringify([[{ a: 1, b: 2 }, { x: 10, y: 20 }]]),
        expectedJson: JSON.stringify([{ y: 20, x: 10 }, { b: 2, a: 1 }]),
        isHidden: false,
        orderIndependent: true,
      },
      {
        index: 2,
        argsJson: JSON.stringify([true]),
        expectedJson: JSON.stringify(true),
        isHidden: true,
        orderIndependent: false,
      },
    ];

    const jsRes = await runInDocker({
      language: 'javascript',
      code: 'function transform(x) { return Array.isArray(x) ? x.slice().reverse() : x; }',
      functionName: 'transform',
      testCases: orderTestCases,
      timeLimitMs: 2000,
      memoryLimitMb: 128,
    });
    assert.equal(jsRes.status, 'OK', `JS Docker shim failed: ${jsRes.error}`);
    assert.equal(jsRes.results[0].passed, true);
    assert.equal(jsRes.results[1].passed, true);
    assert.equal(jsRes.results[1].actualDisplay, null);

    // Python strict bool vs int check (1 !== True) + canonical object/list sort
    const pyPass = await runInDocker({
      language: 'python',
      code: 'def transform(x):\n    return list(reversed(x)) if isinstance(x, list) else x',
      functionName: 'transform',
      testCases: orderTestCases,
      timeLimitMs: 2000,
      memoryLimitMb: 128,
    });
    assert.equal(pyPass.status, 'OK');
    assert.equal(pyPass.results[0].passed, true);
    assert.equal(pyPass.results[1].passed, true);

    const pyBoolCheck = await runInDocker({
      language: 'python',
      code: 'def transform(x):\n    return 1',
      functionName: 'transform',
      testCases: [orderTestCases[1]],
      timeLimitMs: 2000,
      memoryLimitMb: 128,
    });
    assert.equal(pyBoolCheck.status, 'OK');
    assert.equal(pyBoolCheck.results[0].passed, false);
    assert.equal(pyBoolCheck.results[0].status, 'Wrong Answer');
  } finally {
    process.env.PATH = origPath;
    await fs.rm(shimDir, { recursive: true, force: true });
  }
});

test('evaluateSolution refuses uncontainerized subprocess mode in production', async () => {
  const twoSum = DEFAULT_CHALLENGES.find((c) => c.slug === 'two-sum');
  const prevEnv = env.nodeEnv;
  const prevMode = env.executionMode;
  const prevRestricted = env.restrictedContainerIsolated;

  try {
    env.nodeEnv = 'production';
    env.executionMode = 'subprocess';
    env.restrictedContainerIsolated = false;

    await assert.rejects(
      evaluateSolution({
        language: 'javascript',
        code: 'function twoSum(a, b) { return [0, 1]; }',
        challenge: twoSum,
      }),
      /requires Docker isolation/
    );
  } finally {
    env.nodeEnv = prevEnv;
    env.executionMode = prevMode;
    env.restrictedContainerIsolated = prevRestricted;
  }
});
