// utils/jwt.js
import jwt from 'jsonwebtoken';
import { accessTokenSecret, refreshTokenSecret } from '../config/index.js';

// Generate access token (3 minutes)
export const generateAccessToken = (user) => {
  return jwt.sign(
    { userId: user.id, username: user.username, role: user.role },
    accessTokenSecret,
    { expiresIn: '3m' }
  );
};

// Generate refresh token (5 minutes)
export const generateRefreshToken = (user) => {
  return jwt.sign(
    { userId: user.id },
    refreshTokenSecret,
    { expiresIn: '5m' }
  );
};

// Verify token
export const verifyToken = (token, secret) => {
  try {
    return jwt.verify(token, secret);
  } catch (err) {
    return null;
  }
};