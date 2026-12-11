import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { validateCredentials } from '../utils/validation.js';

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many sign-in attempts. Please try again in 15 minutes.' },
});

function createToken(userId) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required.');
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

router.post('/register', authLimiter, async (req, res) => {
  const { errors, value } = validateCredentials(req.body, { registration: true });
  if (errors.length) return res.status(400).json({ message: errors[0], errors });

  const user = await User.create(value);
  return res.status(201).json({
    token: createToken(user.id),
    user: { id: user.id, name: user.name, email: user.email },
  });
});

router.post('/login', authLimiter, async (req, res) => {
  const { errors, value } = validateCredentials(req.body);
  if (errors.length) return res.status(400).json({ message: errors[0], errors });

  const user = await User.findOne({ email: value.email }).select('+password');
  if (!user || !(await user.comparePassword(value.password))) {
    return res.status(401).json({ message: 'Email or password is incorrect.' });
  }
  return res.json({
    token: createToken(user.id),
    user: { id: user.id, name: user.name, email: user.email },
  });
});

export default router;
