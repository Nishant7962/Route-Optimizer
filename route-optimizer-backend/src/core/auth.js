import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { AppError } from '../middleware/errorHandler.js';

export function signToken(payload) {
  return jwt.sign(payload, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, config.JWT_SECRET);
  } catch {
    return null;
  }
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('Missing or invalid Authorization header', 401, 'UNAUTHORIZED'));
  }
  const token = header.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    return next(new AppError('Token is invalid or expired', 401, 'UNAUTHORIZED'));
  }
  req.user = payload;
  next();
}
