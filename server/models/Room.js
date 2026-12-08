import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
    avatarColor: { type: String, default: '#06b6d4' },
    isReady: { type: Boolean, default: false },
    connectionStatus: {
      type: String,
      enum: ['connected', 'disconnected'],
      default: 'connected',
    },
    lastSeenAt: { type: Date, default: Date.now },
    joinedAt: { type: Date, default: Date.now },
    score: { type: Number, default: 0 },
    passedTests: { type: Number, default: 0 },
    totalTests: { type: Number, default: 0 },
    accepted: { type: Boolean, default: false },
    bestSubmissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', default: null },
    bestSubmissionAt: { type: Date, default: null },
    acceptedAt: { type: Date, default: null },
    completionTimeMs: { type: Number, default: null },
    submissionCount: { type: Number, default: 0 },
    rank: { type: Number, default: 1 },
  },
  { _id: false }
);

const roomEventSchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    message: { type: String, required: true },
    username: { type: String, default: null },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 60,
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hostUsername: {
      type: String,
      required: true,
    },
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
    },
    difficulty: {
      type: String,
      enum: ['any', 'easy', 'medium', 'hard'],
      default: 'any',
    },
    category: {
      type: String,
      default: 'any',
    },
    durationSeconds: {
      type: Number,
      required: true,
      min: 60,
      max: 3600,
      default: 600,
    },
    maxPlayers: {
      type: Number,
      required: true,
      min: 2,
      max: 20,
      default: 8,
    },
    allowLateJoin: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ['waiting', 'ready', 'starting', 'running', 'completed', 'cancelled'],
      default: 'waiting',
      index: true,
    },
    challengeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Challenge',
      required: true,
    },
    countdownEndsAt: {
      type: Date,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    endsAt: {
      type: Date,
      default: null,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    winnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    winnerUsername: {
      type: String,
      default: null,
    },
    participants: {
      type: [participantSchema],
      default: [],
    },
    events: {
      type: [roomEventSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const Room = mongoose.model('Room', roomSchema);
