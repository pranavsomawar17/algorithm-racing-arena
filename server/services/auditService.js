import { AuditLog } from '../models/AuditLog.js';

export async function logAuditEvent({
  userId = null,
  username = null,
  roomCode = null,
  ip = '',
  eventType,
  severity = 'low',
  details,
}) {
  try {
    await AuditLog.create({
      userId,
      username,
      roomCode,
      ip,
      eventType,
      severity,
      details,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record event:', err.message);
  }
}
