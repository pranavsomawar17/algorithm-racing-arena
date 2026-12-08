import mongoose from 'mongoose';

export const CHALLENGE_CATEGORIES = [
  'Arrays',
  'Strings',
  'Sorting',
  'Searching',
  'Recursion',
  'Dynamic Programming',
  'Graph Algorithms',
  'Trees',
  'Mathematics',
  'Greedy Algorithms',
];

const exampleSchema = new mongoose.Schema(
  {
    input: { type: String, required: true },
    output: { type: String, required: true },
    explanation: { type: String, default: '' },
  },
  { _id: false }
);

const testCaseSchema = new mongoose.Schema(
  {
    inputDisplay: { type: String, required: true },
    argsJson: { type: String, required: true },
    expectedJson: { type: String, required: true },
    expectedDisplay: { type: String, required: true },
    isHidden: { type: Boolean, default: false },
    explanation: { type: String, default: '' },
    orderIndependent: { type: Boolean, default: false },
  },
  { _id: false }
);

const challengeSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      required: true,
    },
    category: {
      type: String,
      enum: CHALLENGE_CATEGORIES,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    inputFormat: {
      type: String,
      required: true,
    },
    outputFormat: {
      type: String,
      required: true,
    },
    constraints: {
      type: [String],
      default: [],
    },
    examples: {
      type: [exampleSchema],
      default: [],
    },
    functionName: {
      javascript: { type: String, required: true },
      python: { type: String, required: true },
    },
    starterCode: {
      javascript: { type: String, required: true },
      python: { type: String, required: true },
    },
    testCases: {
      type: [testCaseSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'A challenge must contain at least one test case',
      },
    },
    timeLimitMs: {
      type: Number,
      default: 2000,
      min: 500,
      max: 10000,
    },
    memoryLimitMb: {
      type: Number,
      default: 128,
      min: 32,
      max: 512,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

challengeSchema.methods.toPublicDTO = function toPublicDTO() {
  const visibleTestCases = (this.testCases || [])
    .map((tc, index) => ({
      index: index + 1,
      inputDisplay: tc.inputDisplay,
      expectedDisplay: tc.expectedDisplay,
      explanation: tc.explanation,
      isHidden: Boolean(tc.isHidden),
    }))
    .filter((tc) => !tc.isHidden);

  const totalTestCases = (this.testCases || []).length;
  const hiddenTestCasesCount = totalTestCases - visibleTestCases.length;

  return {
    id: this._id.toString(),
    slug: this.slug,
    title: this.title,
    difficulty: this.difficulty,
    category: this.category,
    description: this.description,
    inputFormat: this.inputFormat,
    outputFormat: this.outputFormat,
    constraints: this.constraints,
    examples: this.examples,
    functionName: this.functionName,
    starterCode: this.starterCode,
    visibleTestCases,
    totalTestCases,
    visibleTestCasesCount: visibleTestCases.length,
    hiddenTestCasesCount,
    timeLimitMs: this.timeLimitMs,
    memoryLimitMb: this.memoryLimitMb,
    isActive: this.isActive,
  };
};

export const Challenge = mongoose.model('Challenge', challengeSchema);
