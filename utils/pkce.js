// utils/pkce.js
import crypto from 'crypto';

// Generate random string for code_verifier
export const generateCodeVerifier = () => {
  return crypto.randomBytes(32).toString('base64url');
};

// Generate code_challenge from code_verifier (SHA256)
export const generateCodeChallenge = (codeVerifier) => {
  return crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url');
};

// Generate random state for CSRF protection
export const generateState = () => {
  return crypto.randomBytes(16).toString('hex');
};