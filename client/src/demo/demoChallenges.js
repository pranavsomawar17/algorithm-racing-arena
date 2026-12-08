export const DEMO_CATEGORIES = [
  'Arrays',
  'Strings',
  'Mathematics',
  'Searching',
  'Sorting',
  'Dynamic Programming',
  'Greedy Algorithms',
  'Graph Algorithms',
];

export const DEMO_CHALLENGES = [
  {
    id: 'demo-two-sum',
    slug: 'two-sum',
    title: 'Two Sum Velocity',
    difficulty: 'easy',
    category: 'Arrays',
    description:
      'Given an array of integers `nums` and an integer `target`, return the indices `[i, j]` (`i != j`) of the two numbers such that they add up to `target`.\n\nEach input has at least one valid solution, and you may not use the same element twice.',
    inputFormat: 'nums: integer[], target: integer',
    outputFormat: 'integer[2] — zero-based indices [i, j]',
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^9 <= nums[i] <= 10^9',
      'Aim for O(n) time complexity using a hash map.',
    ],
    examples: [
      {
        input: 'nums = [2, 7, 11, 15], target = 9',
        output: '[0, 1]',
        explanation: 'nums[0] + nums[1] = 2 + 7 = 9.',
      },
      {
        input: 'nums = [3, 2, 4], target = 6',
        output: '[1, 2]',
        explanation: 'nums[1] + nums[2] = 2 + 4 = 6.',
      },
    ],
    functionName: { javascript: 'twoSum', python: 'two_sum' },
    starterCode: {
      javascript: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i];
    if (seen.has(diff)) return [seen.get(diff), i];
    seen.set(nums[i], i);
  }
  return [];
}
`,
      python: `def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i
    return []
`,
    },
    visibleTestCases: [
      { index: 1, inputDisplay: 'nums = [2, 7, 11, 15], target = 9', expectedDisplay: '[0, 1]', isHidden: false },
      { index: 2, inputDisplay: 'nums = [3, 2, 4], target = 6', expectedDisplay: '[1, 2]', isHidden: false },
    ],
    _cases: [
      { index: 1, inputDisplay: 'nums = [2, 7, 11, 15], target = 9', args: [[2, 7, 11, 15], 9], expected: [0, 1], expectedDisplay: '[0, 1]', isHidden: false, orderIndependent: true },
      { index: 2, inputDisplay: 'nums = [3, 2, 4], target = 6', args: [[3, 2, 4], 6], expected: [1, 2], expectedDisplay: '[1, 2]', isHidden: false, orderIndependent: true },
      { index: 3, args: [[3, 3], 6], expected: [0, 1], isHidden: true, orderIndependent: true },
      { index: 4, args: [[-3, 4, 3, 90], 0], expected: [0, 2], isHidden: true, orderIndependent: true },
      { index: 5, args: [[1, 5, 8, 12, 19, 24], 31], expected: [3, 4], isHidden: true, orderIndependent: true },
    ],
    totalTestCases: 5,
    visibleTestCasesCount: 2,
    hiddenTestCasesCount: 3,
    timeLimitMs: 2000,
    memoryLimitMb: 128,
    isActive: true,
  },
  {
    id: 'demo-valid-parentheses',
    slug: 'valid-parentheses',
    title: 'Balanced Bracket Sprint',
    difficulty: 'easy',
    category: 'Strings',
    description:
      'Given a string `s` containing just the characters `(`, `)`, `{`, `}`, `[` and `]`, determine if the input string is valid.',
    inputFormat: 's: string',
    outputFormat: 'boolean',
    constraints: ['0 <= s.length <= 10^4', 's consists only of ()[]{}'],
    examples: [
      { input: 's = "()[]{}"', output: 'true', explanation: 'All brackets match in order.' },
      { input: 's = "(]"', output: 'false', explanation: 'Mismatched closing bracket.' },
    ],
    functionName: { javascript: 'isValidBrackets', python: 'is_valid_brackets' },
    starterCode: {
      javascript: `/**
 * @param {string} s
 * @return {boolean}
 */
function isValidBrackets(s) {
  // Write your solution here
  
}
`,
      python: `def is_valid_brackets(s):
    # Write your solution here
    pass
`,
    },
    visibleTestCases: [
      { index: 1, inputDisplay: 's = "()[]{}"', expectedDisplay: 'true', isHidden: false },
      { index: 2, inputDisplay: 's = "(]"', expectedDisplay: 'false', isHidden: false },
    ],
    _cases: [
      { index: 1, inputDisplay: 's = "()[]{}"', args: ['()[]{}'], expected: true, expectedDisplay: 'true', isHidden: false },
      { index: 2, inputDisplay: 's = "(]"', args: ['(]'], expected: false, expectedDisplay: 'false', isHidden: false },
      { index: 3, args: ['{[]}'], expected: true, isHidden: true },
      { index: 4, args: ['((('], expected: false, isHidden: true },
      { index: 5, args: [''], expected: true, isHidden: true },
    ],
    totalTestCases: 5,
    visibleTestCasesCount: 2,
    hiddenTestCasesCount: 3,
    timeLimitMs: 2000,
    memoryLimitMb: 128,
    isActive: true,
  },
  {
    id: 'demo-coin-change',
    slug: 'coin-change',
    title: 'Minimum Coin Pitstop',
    difficulty: 'medium',
    category: 'Dynamic Programming',
    description:
      'You are given an integer array `coins` and an integer `amount`. Return the fewest number of coins needed to make up that amount, or `-1` if impossible.',
    inputFormat: 'coins: integer[], amount: integer',
    outputFormat: 'integer — minimum number of coins or -1',
    constraints: ['1 <= coins.length <= 12', '0 <= amount <= 10^4'],
    examples: [
      { input: 'coins = [1, 2, 5], amount = 11', output: '3', explanation: '11 = 5 + 5 + 1.' },
      { input: 'coins = [2], amount = 3', output: '-1', explanation: 'Cannot form 3.' },
    ],
    functionName: { javascript: 'coinChange', python: 'coin_change' },
    starterCode: {
      javascript: `/**
 * @param {number[]} coins
 * @param {number} amount
 * @return {number}
 */
function coinChange(coins, amount) {
  // Write your solution here
  
}
`,
      python: `def coin_change(coins, amount):
    # Write your solution here
    pass
`,
    },
    visibleTestCases: [
      { index: 1, inputDisplay: 'coins = [1, 2, 5], amount = 11', expectedDisplay: '3', isHidden: false },
      { index: 2, inputDisplay: 'coins = [2], amount = 3', expectedDisplay: '-1', isHidden: false },
    ],
    _cases: [
      { index: 1, inputDisplay: 'coins = [1, 2, 5], amount = 11', args: [[1, 2, 5], 11], expected: 3, expectedDisplay: '3', isHidden: false },
      { index: 2, inputDisplay: 'coins = [2], amount = 3', args: [[2], 3], expected: -1, expectedDisplay: '-1', isHidden: false },
      { index: 3, args: [[1], 0], expected: 0, isHidden: true },
      { index: 4, args: [[186, 419, 83, 408], 6249], expected: 20, isHidden: true },
    ],
    totalTestCases: 4,
    visibleTestCasesCount: 2,
    hiddenTestCasesCount: 2,
    timeLimitMs: 2000,
    memoryLimitMb: 128,
    isActive: true,
  },
  {
    id: 'demo-jump-game',
    slug: 'jump-game',
    title: 'Greedy Boost Jump',
    difficulty: 'medium',
    category: 'Greedy Algorithms',
    description:
      'Given an integer array `nums` where `nums[i]` represents your maximum jump length from index `i`, return `true` if you can reach the last index, or `false` otherwise.',
    inputFormat: 'nums: integer[]',
    outputFormat: 'boolean',
    constraints: ['1 <= nums.length <= 10^4', '0 <= nums[i] <= 10^5'],
    examples: [
      { input: 'nums = [2, 3, 1, 1, 4]', output: 'true' },
      { input: 'nums = [3, 2, 1, 0, 4]', output: 'false' },
    ],
    functionName: { javascript: 'canJump', python: 'can_jump' },
    starterCode: {
      javascript: `/**
 * @param {number[]} nums
 * @return {boolean}
 */
function canJump(nums) {
  // Write your solution here
  
}
`,
      python: `def can_jump(nums):
    # Write your solution here
    pass
`,
    },
    visibleTestCases: [
      { index: 1, inputDisplay: 'nums = [2, 3, 1, 1, 4]', expectedDisplay: 'true', isHidden: false },
      { index: 2, inputDisplay: 'nums = [3, 2, 1, 0, 4]', expectedDisplay: 'false', isHidden: false },
    ],
    _cases: [
      { index: 1, inputDisplay: 'nums = [2, 3, 1, 1, 4]', args: [[2, 3, 1, 1, 4]], expected: true, expectedDisplay: 'true', isHidden: false },
      { index: 2, inputDisplay: 'nums = [3, 2, 1, 0, 4]', args: [[3, 2, 1, 0, 4]], expected: false, expectedDisplay: 'false', isHidden: false },
      { index: 3, args: [[0]], expected: true, isHidden: true },
      { index: 4, args: [[1, 1, 0, 1]], expected: false, isHidden: true },
    ],
    totalTestCases: 4,
    visibleTestCasesCount: 2,
    hiddenTestCasesCount: 2,
    timeLimitMs: 2000,
    memoryLimitMb: 128,
    isActive: true,
  },
  {
    id: 'demo-network-delay',
    slug: 'network-delay-time',
    title: 'Signal Circuit Grand Prix',
    difficulty: 'hard',
    category: 'Graph Algorithms',
    description:
      'Given directed weighted edges `times` where `times[i] = [u, v, w]` across `n` nodes (`1..n`), return the minimum time for a signal from node `k` to reach all `n` nodes, or `-1` if impossible.',
    inputFormat: 'times: integer[][], n: integer, k: integer',
    outputFormat: 'integer — minimum time or -1',
    constraints: ['1 <= k <= n <= 100', '1 <= times.length <= 6000'],
    examples: [
      { input: 'times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2', output: '2' },
      { input: 'times = [[1,2,1]], n = 2, k = 2', output: '-1' },
    ],
    functionName: { javascript: 'networkDelay', python: 'network_delay' },
    starterCode: {
      javascript: `/**
 * @param {number[][]} times
 * @param {number} n
 * @param {number} k
 * @return {number}
 */
function networkDelay(times, n, k) {
  // Write your solution here
  
}
`,
      python: `def network_delay(times, n, k):
    # Write your solution here
    pass
`,
    },
    visibleTestCases: [
      { index: 1, inputDisplay: 'times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2', expectedDisplay: '2', isHidden: false },
      { index: 2, inputDisplay: 'times = [[1,2,1]], n = 2, k = 2', expectedDisplay: '-1', isHidden: false },
    ],
    _cases: [
      { index: 1, inputDisplay: 'times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2', args: [[[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2], expected: 2, expectedDisplay: '2', isHidden: false },
      { index: 2, inputDisplay: 'times = [[1,2,1]], n = 2, k = 2', args: [[[1, 2, 1]], 2, 2], expected: -1, expectedDisplay: '-1', isHidden: false },
      { index: 3, args: [[[1, 2, 1], [2, 3, 2], [1, 3, 4]], 3, 1], expected: 3, isHidden: true },
    ],
    totalTestCases: 3,
    visibleTestCasesCount: 2,
    hiddenTestCasesCount: 1,
    timeLimitMs: 2000,
    memoryLimitMb: 128,
    isActive: true,
  },
];

export function stripChallengeForPublic(ch) {
  const copy = { ...ch };
  delete copy._cases;
  return copy;
}
