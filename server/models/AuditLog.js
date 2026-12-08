import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    username: { type: String, default: null },
    roomCode: { type: String, default: null },
    ip: { type: String, default: '' },
    eventType: {
      type: String,
      enum: [
        'rate_limit_exceeded',
        'duplicate_submission',
        'rapid_submission',
        'unauthorized_room_access',
        'invalid_submission_state',
        'code_security_violation',
        'competition_cancelled',
        'admin_action',
      ],
      required: true,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'low',
    },
    details: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
