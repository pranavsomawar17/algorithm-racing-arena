import mongoose from 'mongoose';

const competitionHistorySchema = new mongoose.Schema(
  {
    roomCode: { type: String, required: true },
    roomName: { type: String, default: '' },
    challengeTitle: { type: String, required: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    rank: { type: Number, required: true },
    totalPlayers: { type: Number, required: true },
    score: { type: Number, default: 0 },
    passedTests: { type: Number, default: 0 },
    totalTests: { type: Number, default: 0 },
    accepted: { type: Boolean, default: false },
    completionTimeMs: { type: Number, default: null },
    completedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 24,
      match: /^[a-zA-Z0-9_-]+$/,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['player', 'admin'],
      default: 'player',
    },
    bio: {
      type: String,
      maxlength: 280,
      default: '',
    },
    avatarColor: {
      type: String,
      default: '#06b6d4',
    },
    preferredLanguage: {
      type: String,
      enum: ['javascript', 'python'],
      default: 'javascript',
    },
    stats: {
      competitionsPlayed: { type: Number, default: 0 },
      wins: { type: Number, default: 0 },
      losses: { type: Number, default: 0 },
      totalSolved: { type: Number, default: 0 },
      totalSubmissions: { type: Number, default: 0 },
      acceptedSubmissions: { type: Number, default: 0 },
      bestRank: { type: Number, default: null },
      rating: { type: Number, default: 1000 },
    },
    competitionHistory: {
      type: [competitionHistorySchema],
      default: [],
    },
    isSuspended: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toPublicProfile = function toPublicProfile() {
  return {
    id: this._id.toString(),
    username: this.username,
    email: this.email,
    role: this.role,
    bio: this.bio,
    avatarColor: this.avatarColor,
    preferredLanguage: this.preferredLanguage,
    stats: this.stats,
    competitionHistory: this.competitionHistory.slice(-25).reverse(),
    isSuspended: this.isSuspended,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
