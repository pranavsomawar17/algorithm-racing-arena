import bcrypt from 'bcryptjs';
import { Challenge } from '../models/Challenge.js';
import { User } from '../models/User.js';
import { env } from '../config/env.js';

export const DEFAULT_CHALLENGES = [
  {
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
      '-10^9 <= target <= 10^9',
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
  // Write your solution here
  
}
`,
      python: `def two_sum(nums, target):
    """
    :type nums: List[int]
    :type target: int
    :rtype: List[int]
    """
    # Write your solution here
    pass
`,
    },
    testCases: [
      {
        inputDisplay: 'nums = [2, 7, 11, 15], target = 9',
        argsJson: JSON.stringify([[2, 7, 11, 15], 9]),
        expectedJson: JSON.stringify([0, 1]),
        expectedDisplay: '[0, 1]',
        isHidden: false,
        explanation: '2 + 7 = 9',
        orderIndependent: true,
      },
      {
        inputDisplay: 'nums = [3, 2, 4], target = 6',
        argsJson: JSON.stringify([[3, 2, 4], 6]),
        expectedJson: JSON.stringify([1, 2]),
        expectedDisplay: '[1, 2]',
        isHidden: false,
        explanation: '2 + 4 = 6',
        orderIndependent: true,
      },
      {
        inputDisplay: 'nums = [3, 3], target = 6',
        argsJson: JSON.stringify([[3, 3], 6]),
        expectedJson: JSON.stringify([0, 1]),
        expectedDisplay: '[0, 1]',
        isHidden: true,
        orderIndependent: true,
      },
      {
        inputDisplay: 'nums = [-3, 4, 3, 90], target = 0',
        argsJson: JSON.stringify([[-3, 4, 3, 90], 0]),
        expectedJson: JSON.stringify([0, 2]),
        expectedDisplay: '[0, 2]',
        isHidden: true,
        orderIndependent: true,
      },
      {
        inputDisplay: 'nums = [1, 5, 8, 12, 19, 24], target = 31',
        argsJson: JSON.stringify([[1, 5, 8, 12, 19, 24], 31]),
        expectedJson: JSON.stringify([3, 4]),
        expectedDisplay: '[3, 4]',
        isHidden: true,
        orderIndependent: true,
      },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 128,
  },
  {
    slug: 'valid-parentheses',
    title: 'Balanced Bracket Sprint',
    difficulty: 'easy',
    category: 'Strings',
    description:
      'Given a string `s` containing just the characters `(`, `)`, `{`, `}`, `[` and `]`, determine if the input string is valid.\n\nAn input string is valid if open brackets are closed by the same type of brackets in the correct order and every close bracket has a corresponding open bracket.',
    inputFormat: 's: string',
    outputFormat: 'boolean',
    constraints: ['0 <= s.length <= 10^4', 's consists only of parentheses characters ()[]{}'],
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
    """
    :type s: str
    :rtype: bool
    """
    # Write your solution here
    pass
`,
    },
    testCases: [
      {
        inputDisplay: 's = "()[]{}"',
        argsJson: JSON.stringify(['()[]{}']),
        expectedJson: JSON.stringify(true),
        expectedDisplay: 'true',
        isHidden: false,
      },
      {
        inputDisplay: 's = "(]"',
        argsJson: JSON.stringify(['(]']),
        expectedJson: JSON.stringify(false),
        expectedDisplay: 'false',
        isHidden: false,
      },
      {
        inputDisplay: 's = "{[]}"',
        argsJson: JSON.stringify(['{[]}']),
        expectedJson: JSON.stringify(true),
        expectedDisplay: 'true',
        isHidden: true,
      },
      {
        inputDisplay: 's = "((("',
        argsJson: JSON.stringify(['(((']),
        expectedJson: JSON.stringify(false),
        expectedDisplay: 'false',
        isHidden: true,
      },
      {
        inputDisplay: 's = "([{}])()"',
        argsJson: JSON.stringify(['([{}])()']),
        expectedJson: JSON.stringify(true),
        expectedDisplay: 'true',
        isHidden: true,
      },
      {
        inputDisplay: 's = ""',
        argsJson: JSON.stringify(['']),
        expectedJson: JSON.stringify(true),
        expectedDisplay: 'true',
        isHidden: true,
      },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 128,
  },
  {
    slug: 'count-primes',
    title: 'Prime Sieve Dash',
    difficulty: 'easy',
    category: 'Mathematics',
    description:
      'Given a non-negative integer `n`, return the count of prime numbers that are strictly less than `n`.',
    inputFormat: 'n: integer',
    outputFormat: 'integer — count of primes < n',
    constraints: ['0 <= n <= 5 * 10^5', 'Use the Sieve of Eratosthenes for optimal speed.'],
    examples: [
      { input: 'n = 10', output: '4', explanation: 'Primes less than 10 are 2, 3, 5, and 7.' },
      { input: 'n = 0', output: '0', explanation: 'No primes less than 0.' },
    ],
    functionName: { javascript: 'countPrimes', python: 'count_primes' },
    starterCode: {
      javascript: `/**
 * @param {number} n
 * @return {number}
 */
function countPrimes(n) {
  // Write your solution here
  
}
`,
      python: `def count_primes(n):
    """
    :type n: int
    :rtype: int
    """
    # Write your solution here
    pass
`,
    },
    testCases: [
      {
        inputDisplay: 'n = 10',
        argsJson: JSON.stringify([10]),
        expectedJson: JSON.stringify(4),
        expectedDisplay: '4',
        isHidden: false,
      },
      {
        inputDisplay: 'n = 0',
        argsJson: JSON.stringify([0]),
        expectedJson: JSON.stringify(0),
        expectedDisplay: '0',
        isHidden: false,
      },
      {
        inputDisplay: 'n = 1',
        argsJson: JSON.stringify([1]),
        expectedJson: JSON.stringify(0),
        expectedDisplay: '0',
        isHidden: true,
      },
      {
        inputDisplay: 'n = 2',
        argsJson: JSON.stringify([2]),
        expectedJson: JSON.stringify(0),
        expectedDisplay: '0',
        isHidden: true,
      },
      {
        inputDisplay: 'n = 100',
        argsJson: JSON.stringify([100]),
        expectedJson: JSON.stringify(25),
        expectedDisplay: '25',
        isHidden: true,
      },
      {
        inputDisplay: 'n = 5000',
        argsJson: JSON.stringify([5000]),
        expectedJson: JSON.stringify(669),
        expectedDisplay: '669',
        isHidden: true,
      },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 128,
  },
  {
    slug: 'search-rotated-array',
    title: 'Rotated Binary Turbo',
    difficulty: 'medium',
    category: 'Searching',
    description:
      'There is an integer array `nums` sorted in ascending order (with distinct values) that was rotated at an unknown pivot index.\n\nGiven the rotated array `nums` and an integer `target`, return the index of `target` if it is in `nums`, or `-1` if it is not in `nums`.\n\nYou should write an algorithm with `O(log n)` runtime complexity.',
    inputFormat: 'nums: integer[], target: integer',
    outputFormat: 'integer — index or -1',
    constraints: ['1 <= nums.length <= 5000', 'All values of nums are unique.'],
    examples: [
      {
        input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 0',
        output: '4',
        explanation: '0 is located at index 4.',
      },
      {
        input: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 3',
        output: '-1',
        explanation: '3 does not exist in nums.',
      },
    ],
    functionName: { javascript: 'searchRotated', python: 'search_rotated' },
    starterCode: {
      javascript: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number}
 */
function searchRotated(nums, target) {
  // Write your solution here
  
}
`,
      python: `def search_rotated(nums, target):
    """
    :type nums: List[int]
    :type target: int
    :rtype: int
    """
    # Write your solution here
    pass
`,
    },
    testCases: [
      {
        inputDisplay: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 0',
        argsJson: JSON.stringify([[4, 5, 6, 7, 0, 1, 2], 0]),
        expectedJson: JSON.stringify(4),
        expectedDisplay: '4',
        isHidden: false,
      },
      {
        inputDisplay: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 3',
        argsJson: JSON.stringify([[4, 5, 6, 7, 0, 1, 2], 3]),
        expectedJson: JSON.stringify(-1),
        expectedDisplay: '-1',
        isHidden: false,
      },
      {
        inputDisplay: 'nums = [1], target = 0',
        argsJson: JSON.stringify([[1], 0]),
        expectedJson: JSON.stringify(-1),
        expectedDisplay: '-1',
        isHidden: true,
      },
      {
        inputDisplay: 'nums = [1], target = 1',
        argsJson: JSON.stringify([[1], 1]),
        expectedJson: JSON.stringify(0),
        expectedDisplay: '0',
        isHidden: true,
      },
      {
        inputDisplay: 'nums = [6, 7, 8, 1, 2, 3, 4, 5], target = 6',
        argsJson: JSON.stringify([[6, 7, 8, 1, 2, 3, 4, 5], 6]),
        expectedJson: JSON.stringify(0),
        expectedDisplay: '0',
        isHidden: true,
      },
      {
        inputDisplay: 'nums = [3, 1], target = 1',
        argsJson: JSON.stringify([[3, 1], 1]),
        expectedJson: JSON.stringify(1),
        expectedDisplay: '1',
        isHidden: true,
      },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 128,
  },
  {
    slug: 'merge-intervals',
    title: 'Interval Merger GT',
    difficulty: 'medium',
    category: 'Sorting',
    description:
      'Given an array of `intervals` where `intervals[i] = [start_i, end_i]`, merge all overlapping intervals and return an array of the non-overlapping intervals sorted by start time.',
    inputFormat: 'intervals: integer[][]',
    outputFormat: 'integer[][] — sorted merged intervals',
    constraints: ['0 <= intervals.length <= 10^4', 'intervals[i].length == 2'],
    examples: [
      {
        input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]',
        output: '[[1,6],[8,10],[15,18]]',
        explanation: 'Intervals [1,3] and [2,6] overlap and merge into [1,6].',
      },
      {
        input: 'intervals = [[1,4],[4,5]]',
        output: '[[1,5]]',
        explanation: 'Touching intervals [1,4] and [4,5] merge into [1,5].',
      },
    ],
    functionName: { javascript: 'mergeIntervals', python: 'merge_intervals' },
    starterCode: {
      javascript: `/**
 * @param {number[][]} intervals
 * @return {number[][]}
 */
function mergeIntervals(intervals) {
  // Write your solution here
  
}
`,
      python: `def merge_intervals(intervals):
    """
    :type intervals: List[List[int]]
    :rtype: List[List[int]]
    """
    # Write your solution here
    pass
`,
    },
    testCases: [
      {
        inputDisplay: 'intervals = [[1,3],[2,6],[8,10],[15,18]]',
        argsJson: JSON.stringify([[[1, 3], [2, 6], [8, 10], [15, 18]]]),
        expectedJson: JSON.stringify([[1, 6], [8, 10], [15, 18]]),
        expectedDisplay: '[[1,6],[8,10],[15,18]]',
        isHidden: false,
      },
      {
        inputDisplay: 'intervals = [[1,4],[4,5]]',
        argsJson: JSON.stringify([[[1, 4], [4, 5]]]),
        expectedJson: JSON.stringify([[1, 5]]),
        expectedDisplay: '[[1,5]]',
        isHidden: false,
      },
      {
        inputDisplay: 'intervals = [[4,7],[1,4]]',
        argsJson: JSON.stringify([[[4, 7], [1, 4]]]),
        expectedJson: JSON.stringify([[1, 7]]),
        expectedDisplay: '[[1,7]]',
        isHidden: true,
      },
      {
        inputDisplay: 'intervals = [[1,10],[2,3],[4,5],[6,7]]',
        argsJson: JSON.stringify([[[1, 10], [2, 3], [4, 5], [6, 7]]]),
        expectedJson: JSON.stringify([[1, 10]]),
        expectedDisplay: '[[1,10]]',
        isHidden: true,
      },
      {
        inputDisplay: 'intervals = []',
        argsJson: JSON.stringify([[]]),
        expectedJson: JSON.stringify([]),
        expectedDisplay: '[]',
        isHidden: true,
      },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 128,
  },
  {
    slug: 'coin-change',
    title: 'Minimum Coin Pitstop',
    difficulty: 'medium',
    category: 'Dynamic Programming',
    description:
      'You are given an integer array `coins` representing coins of different denominations and an integer `amount` representing a total amount of money.\n\nReturn the fewest number of coins needed to make up that amount. If that amount cannot be made up by any combination of the coins, return `-1`. You may assume an infinite supply of each coin.',
    inputFormat: 'coins: integer[], amount: integer',
    outputFormat: 'integer — minimum number of coins or -1',
    constraints: ['1 <= coins.length <= 12', '1 <= coins[i] <= 2^31 - 1', '0 <= amount <= 10^4'],
    examples: [
      {
        input: 'coins = [1, 2, 5], amount = 11',
        output: '3',
        explanation: '11 = 5 + 5 + 1 (3 coins).',
      },
      {
        input: 'coins = [2], amount = 3',
        output: '-1',
        explanation: 'Cannot form 3 using only 2s.',
      },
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
    """
    :type coins: List[int]
    :type amount: int
    :rtype: int
    """
    # Write your solution here
    pass
`,
    },
    testCases: [
      {
        inputDisplay: 'coins = [1, 2, 5], amount = 11',
        argsJson: JSON.stringify([[1, 2, 5], 11]),
        expectedJson: JSON.stringify(3),
        expectedDisplay: '3',
        isHidden: false,
      },
      {
        inputDisplay: 'coins = [2], amount = 3',
        argsJson: JSON.stringify([[2], 3]),
        expectedJson: JSON.stringify(-1),
        expectedDisplay: '-1',
        isHidden: false,
      },
      {
        inputDisplay: 'coins = [1], amount = 0',
        argsJson: JSON.stringify([[1], 0]),
        expectedJson: JSON.stringify(0),
        expectedDisplay: '0',
        isHidden: true,
      },
      {
        inputDisplay: 'coins = [186, 419, 83, 408], amount = 6249',
        argsJson: JSON.stringify([[186, 419, 83, 408], 6249]),
        expectedJson: JSON.stringify(20),
        expectedDisplay: '20',
        isHidden: true,
      },
      {
        inputDisplay: 'coins = [2, 5, 10, 1], amount = 27',
        argsJson: JSON.stringify([[2, 5, 10, 1], 27]),
        expectedJson: JSON.stringify(4),
        expectedDisplay: '4',
        isHidden: true,
      },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 128,
  },
  {
    slug: 'generate-parentheses',
    title: 'Recursive Parentheses Forge',
    difficulty: 'medium',
    category: 'Recursion',
    description:
      'Given `n` pairs of parentheses, write a recursive backtracking function to generate all combinations of well-formed parentheses.',
    inputFormat: 'n: integer',
    outputFormat: 'string[] — all valid combinations',
    constraints: ['1 <= n <= 8'],
    examples: [
      {
        input: 'n = 3',
        output: '["((()))","(()())","(())()","()(())","()()()"]',
        explanation: 'All 5 valid combinations of 3 pairs.',
      },
      {
        input: 'n = 1',
        output: '["()"]',
      },
    ],
    functionName: { javascript: 'generateParentheses', python: 'generate_parentheses' },
    starterCode: {
      javascript: `/**
 * @param {number} n
 * @return {string[]}
 */
function generateParentheses(n) {
  // Write your solution here
  
}
`,
      python: `def generate_parentheses(n):
    """
    :type n: int
    :rtype: List[str]
    """
    # Write your solution here
    pass
`,
    },
    testCases: [
      {
        inputDisplay: 'n = 3',
        argsJson: JSON.stringify([3]),
        expectedJson: JSON.stringify(['((()))', '(()())', '(())()', '()(())', '()()()']),
        expectedDisplay: '["((()))","(()())","(())()","()(())","()()()"]',
        isHidden: false,
        orderIndependent: true,
      },
      {
        inputDisplay: 'n = 1',
        argsJson: JSON.stringify([1]),
        expectedJson: JSON.stringify(['()']),
        expectedDisplay: '["()"]',
        isHidden: false,
        orderIndependent: true,
      },
      {
        inputDisplay: 'n = 2',
        argsJson: JSON.stringify([2]),
        expectedJson: JSON.stringify(['(())', '()()']),
        expectedDisplay: '["(())","()()"]',
        isHidden: true,
        orderIndependent: true,
      },
      {
        inputDisplay: 'n = 4',
        argsJson: JSON.stringify([4]),
        expectedJson: JSON.stringify([
          '(((())))',
          '((()()))',
          '((())())',
          '((()))()',
          '(()(()))',
          '(()()())',
          '(()())()',
          '(())(())',
          '(())()()',
          '()((()))',
          '()(()())',
          '()(())()',
          '()()(())',
          '()()()()',
        ]),
        expectedDisplay: '14 valid combinations',
        isHidden: true,
        orderIndependent: true,
      },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 128,
  },
  {
    slug: 'level-order-traversal',
    title: 'Binary Tree Level Sweep',
    difficulty: 'medium',
    category: 'Trees',
    description:
      'Given the level-order serialized array `treeArray` of a binary tree (where `null` indicates an absent child of a non-null node), return the level-order traversal of its node values as a 2D array (from left to right, level by level).',
    inputFormat: 'treeArray: (integer | null)[]',
    outputFormat: 'integer[][] — node values grouped by depth level',
    constraints: ['0 <= treeArray.length <= 2000', '-1000 <= node.val <= 1000'],
    examples: [
      {
        input: 'treeArray = [3, 9, 20, null, null, 15, 7]',
        output: '[[3], [9, 20], [15, 7]]',
        explanation: 'Root 3 at depth 0, children 9 & 20 at depth 1, grandchildren 15 & 7 at depth 2.',
      },
      {
        input: 'treeArray = [1]',
        output: '[[1]]',
      },
    ],
    functionName: { javascript: 'levelOrder', python: 'level_order' },
    starterCode: {
      javascript: `/**
 * @param {(number|null)[]} treeArray
 * @return {number[][]}
 */
function levelOrder(treeArray) {
  // treeArray uses BFS level-order serialization with null for missing children
  
}
`,
      python: `def level_order(tree_array):
    """
    :type tree_array: List[Optional[int]]
    :rtype: List[List[int]]
    """
    # tree_array uses BFS level-order serialization with None for missing children
    pass
`,
    },
    testCases: [
      {
        inputDisplay: 'treeArray = [3, 9, 20, null, null, 15, 7]',
        argsJson: JSON.stringify([[3, 9, 20, null, null, 15, 7]]),
        expectedJson: JSON.stringify([[3], [9, 20], [15, 7]]),
        expectedDisplay: '[[3],[9,20],[15,7]]',
        isHidden: false,
      },
      {
        inputDisplay: 'treeArray = [1]',
        argsJson: JSON.stringify([[1]]),
        expectedJson: JSON.stringify([[1]]),
        expectedDisplay: '[[1]]',
        isHidden: false,
      },
      {
        inputDisplay: 'treeArray = []',
        argsJson: JSON.stringify([[]]),
        expectedJson: JSON.stringify([]),
        expectedDisplay: '[]',
        isHidden: true,
      },
      {
        inputDisplay: 'treeArray = [1, null, 2, 3]',
        argsJson: JSON.stringify([[1, null, 2, 3]]),
        expectedJson: JSON.stringify([[1], [2], [3]]),
        expectedDisplay: '[[1],[2],[3]]',
        isHidden: true,
      },
      {
        inputDisplay: 'treeArray = [10, 5, 15, 2, 7, null, 20]',
        argsJson: JSON.stringify([[10, 5, 15, 2, 7, null, 20]]),
        expectedJson: JSON.stringify([[10], [5, 15], [2, 7, 20]]),
        expectedDisplay: '[[10],[5,15],[2,7,20]]',
        isHidden: true,
      },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 128,
  },
  {
    slug: 'jump-game',
    title: 'Greedy Boost Jump',
    difficulty: 'medium',
    category: 'Greedy Algorithms',
    description:
      'You are given an integer array `nums`. You start at index `0`, and each element `nums[i]` represents your maximum jump length from that position.\n\nReturn `true` if you can reach the last index, or `false` otherwise.',
    inputFormat: 'nums: integer[]',
    outputFormat: 'boolean',
    constraints: ['1 <= nums.length <= 10^4', '0 <= nums[i] <= 10^5'],
    examples: [
      {
        input: 'nums = [2, 3, 1, 1, 4]',
        output: 'true',
        explanation: 'Jump 1 step from index 0 to 1, then 3 steps to the last index.',
      },
      {
        input: 'nums = [3, 2, 1, 0, 4]',
        output: 'false',
        explanation: 'Always arrives at index 3 where max jump is 0.',
      },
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
    """
    :type nums: List[int]
    :rtype: bool
    """
    # Write your solution here
    pass
`,
    },
    testCases: [
      {
        inputDisplay: 'nums = [2, 3, 1, 1, 4]',
        argsJson: JSON.stringify([[2, 3, 1, 1, 4]]),
        expectedJson: JSON.stringify(true),
        expectedDisplay: 'true',
        isHidden: false,
      },
      {
        inputDisplay: 'nums = [3, 2, 1, 0, 4]',
        argsJson: JSON.stringify([[3, 2, 1, 0, 4]]),
        expectedJson: JSON.stringify(false),
        expectedDisplay: 'false',
        isHidden: false,
      },
      {
        inputDisplay: 'nums = [0]',
        argsJson: JSON.stringify([[0]]),
        expectedJson: JSON.stringify(true),
        expectedDisplay: 'true',
        isHidden: true,
      },
      {
        inputDisplay: 'nums = [2, 0, 0]',
        argsJson: JSON.stringify([[2, 0, 0]]),
        expectedJson: JSON.stringify(true),
        expectedDisplay: 'true',
        isHidden: true,
      },
      {
        inputDisplay: 'nums = [1, 1, 0, 1]',
        argsJson: JSON.stringify([[1, 1, 0, 1]]),
        expectedJson: JSON.stringify(false),
        expectedDisplay: 'false',
        isHidden: true,
      },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 128,
  },
  {
    slug: 'network-delay-time',
    title: 'Signal Circuit Grand Prix',
    difficulty: 'hard',
    category: 'Graph Algorithms',
    description:
      'You are given a network of `n` nodes labeled `1` to `n` and directed weighted edges `times`, where `times[i] = [u, v, w]` indicates a signal takes `w` milliseconds to travel from node `u` to node `v`.\n\nSend a signal from source node `k`. Return the minimum time it takes for all `n` nodes to receive the signal. If it is impossible for all `n` nodes to receive the signal, return `-1`.',
    inputFormat: 'times: integer[][], n: integer, k: integer',
    outputFormat: 'integer — minimum time or -1',
    constraints: ['1 <= k <= n <= 100', '1 <= times.length <= 6000', '0 <= w <= 100'],
    examples: [
      {
        input: 'times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2',
        output: '2',
        explanation: 'Signal reaches 1 in 1ms, 3 in 1ms, and 4 in 2ms.',
      },
      {
        input: 'times = [[1,2,1]], n = 2, k = 2',
        output: '-1',
        explanation: 'Node 1 cannot be reached from node 2.',
      },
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
  // Write your solution here (Dijkstra's shortest path)
  
}
`,
      python: `def network_delay(times, n, k):
    """
    :type times: List[List[int]]
    :type n: int
    :type k: int
    :rtype: int
    """
    # Write your solution here (Dijkstra's shortest path)
    pass
`,
    },
    testCases: [
      {
        inputDisplay: 'times = [[2,1,1],[2,3,1],[3,4,1]], n = 4, k = 2',
        argsJson: JSON.stringify([[[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2]),
        expectedJson: JSON.stringify(2),
        expectedDisplay: '2',
        isHidden: false,
      },
      {
        inputDisplay: 'times = [[1,2,1]], n = 2, k = 1',
        argsJson: JSON.stringify([[[1, 2, 1]], 2, 1]),
        expectedJson: JSON.stringify(1),
        expectedDisplay: '1',
        isHidden: false,
      },
      {
        inputDisplay: 'times = [[1,2,1]], n = 2, k = 2',
        argsJson: JSON.stringify([[[1, 2, 1]], 2, 2]),
        expectedJson: JSON.stringify(-1),
        expectedDisplay: '-1',
        isHidden: true,
      },
      {
        inputDisplay: 'times = [[1,2,1],[2,3,2],[1,3,4]], n = 3, k = 1',
        argsJson: JSON.stringify([[[1, 2, 1], [2, 3, 2], [1, 3, 4]], 3, 1]),
        expectedJson: JSON.stringify(3),
        expectedDisplay: '3',
        isHidden: true,
      },
      {
        inputDisplay: 'times = [[1,2,1],[2,1,3]], n = 2, k = 2',
        argsJson: JSON.stringify([[[1, 2, 1], [2, 1, 3]], 2, 2]),
        expectedJson: JSON.stringify(3),
        expectedDisplay: '3',
        isHidden: true,
      },
    ],
    timeLimitMs: 2000,
    memoryLimitMb: 128,
  },
];

export async function ensureSeedData() {
  const existingCount = await Challenge.countDocuments();
  if (existingCount === 0) {
    await Challenge.insertMany(DEFAULT_CHALLENGES);
    console.log(`[Seed] Seeded ${DEFAULT_CHALLENGES.length} algorithm challenges.`);
  }

  const adminExists = await User.findOne({ email: env.adminEmail.toLowerCase() });
  if (!adminExists) {
    const passwordHash = await bcrypt.hash(env.adminPassword, 10);
    await User.create({
      username: 'CodyzaAdmin',
      email: env.adminEmail.toLowerCase(),
      passwordHash,
      role: 'admin',
      bio: 'Arena Administrator — Powered by Codyza',
      avatarColor: '#f59e0b',
      preferredLanguage: 'javascript',
    });
    console.log(`[Seed] Created default admin account (${env.adminEmail}).`);
  }
}
