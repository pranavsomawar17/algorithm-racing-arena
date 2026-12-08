import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { signToken } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorMiddleware.js';

const AVATAR_PALETTE = [
  '#06b6d4',
  '#10b981',
  '#8b5cf6',
  '#f59e0b',
  '#ec4899',
  '#3b82f6',
  '#14b8a6',
];

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(24, 'Username must be at most 24 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username may only contain letters, numbers, _ and -'),
  email: z.string().trim().email('Valid email address required').toLowerCase(),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(72, 'Password too long'),
  preferredLanguage: z.enum(['javascript', 'python']).optional(),
});

export const loginSchema = z.object({
  emailOrUsername: z.string().trim().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  bio: z.string().max(280, 'Bio must be at most 280 characters').optional(),
  preferredLanguage: z.enum(['javascript', 'python']).optional(),
  avatarColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color')
    .optional(),
});

export async function register(req, res, next) {
  try {
    const { username, email, password, preferredLanguage } = req.validatedBody;
    const existing = await User.findOne({
      $or: [{ email }, { username: new RegExp(`^${username}$`, 'i') }],
    });

    if (existing) {
      throw new AppError(
        existing.email === email
          ? 'An account with this email already exists'
          : 'Username is already taken',
        409
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const avatarColor = AVATAR_PALETTE[username.length % AVATAR_PALETTE.length];

    const user = await User.create({
      username,
      email,
      passwordHash,
      avatarColor,
      preferredLanguage: preferredLanguage || 'javascript',
    });

    const token = signToken(user);
    return res.status(201).json({
      success: true,
      token,
      user: user.toPublicProfile(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { emailOrUsername, password } = req.validatedBody;
    const query = emailOrUsername.includes('@')
      ? { email: emailOrUsername.toLowerCase() }
      : { username: emailOrUsername };

    const user = await User.findOne(query).select('+passwordHash');
    if (!user) {
      throw new AppError('Invalid credentials', 401);
    }
    if (user.isSuspended) {
      throw new AppError('Your account has been suspended by an administrator', 403);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid credentials', 401);
    }

    const token = signToken(user);
    return res.json({
      success: true,
      token,
      user: user.toPublicProfile(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res) {
  return res.json({
    success: true,
    user: req.user.toPublicProfile(),
  });
}

export async function updateProfile(req, res, next) {
  try {
    const { bio, preferredLanguage, avatarColor } = req.validatedBody;
    if (bio !== undefined) req.user.bio = bio;
    if (preferredLanguage !== undefined) req.user.preferredLanguage = preferredLanguage;
    if (avatarColor !== undefined) req.user.avatarColor = avatarColor;
    await req.user.save();

    return res.json({
      success: true,
      user: req.user.toPublicProfile(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPlayerProfile(req, res, next) {
  try {
    const target = await User.findOne({ username: req.params.username });
    if (!target) {
      throw new AppError('Player not found', 404);
    }
    const profile = target.toPublicProfile();
    delete profile.email;
    return res.json({ success: true, profile });
  } catch (err) {
    return next(err);
  }
}
