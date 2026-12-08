import mongoose from 'mongoose';

const testResultSchema = new mongoose.Schema(
  {
    index: { type: Number, required: true },
    isHidden: { type: Boolean, default: false },
    passed: { type: Boolean, required: true },
    status: { type: String, required: true },
    inputDisplay: { type: String, default: null },
    expectedDisplay: { type: String, default: null },
    actualDisplay: { type: String, default: null },
    stdout: { type: String, default: '' },
    error: { type: String, default: '' },
    executionTimeMs: { type: Number, default: 0 },
  },
  { _id: false }
);

const submissionSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    roomCode: { type: String, required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    username: { type: String, required: true },
    challengeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Challenge', required: true },
    language: { type: String, enum: ['javascript', 'python'], required: true },
    code: { type: String, required: true, maxlength: 50000 },
    codeHash: { type: String, required: true },
    verdict: {
      type: String,
      enum: [
        'Pending',
        'Running',
        'Accepted',
        'Wrong Answer',
        'Runtime Error',
        'Compilation Error',
        'Time Limit Exceeded',
        'Memory Limit Exceeded',
      ],
      default: 'Pending',
    },
    passedTests: { type: Number, default: 0 },
    totalTests: { type: Number, default: 0 },
    visiblePassed: { type: Number, default: 0 },
    visibleTotal: { type: Number, default: 0 },
    hiddenPassed: { type: Number, default: 0 },
    hiddenTotal: { type: Number, default: 0 },
    score: { type: Number, default: 0 },
    executionTimeMs: { type: Number, default: 0 },
    memoryUsedKb: { type: Number, default: 0 },
    testResults: { type: [testResultSchema], default: [] },
    errorMessage: { type: String, default: '' },
    isRunOnly: { type: Boolean, default: false },
    elapsedSinceStartMs: { type: Number, default: 0 },
    submittedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

submissionSchema.index({ roomCode: 1, userId: 1, submittedAt: -1 });

export const Submission = mongoose.model('Submission', submissionSchema);
