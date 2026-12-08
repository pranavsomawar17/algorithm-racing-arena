import crypto from 'node:crypto';
import { Room } from '../models/Room.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export async function generateUniqueRoomCode(length = 6) {
  for (let attempt = 0; attempt < 10; attempt++) {
    let code = '';
    for (let i = 0; i < length; i++) {
      code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
    }
    const existing = await Room.exists({ code });
    if (!existing) return code;
  }
  throw new Error('Failed to generate unique room code');
}
