// controllers/authController.js
import handleAsyncErr from '../utils/handleAsyncErr.js';
import { github } from '../config/index.js';
import { generateCodeChallenge, generateState } from '../utils/pkce.js';
import { generateAccessToken, generateRefreshToken } from '../utils/jwt.js';
import { setAccessToken, setRefreshToken, removeAccessToken, removeRefreshToken } from '../utils/cookies.js';
import { uuidv7 } from 'uuidv7';
import sql from '../db.js';

// Redirect to GitHub OAuth
export const githubLogin = handleAsyncErr(async (req, res) => {
  const state = generateState();
  const codeVerifier = generateCodeChallenge(generateState()); // We'll store this
  const codeChallenge = generateCodeChallenge(codeVerifier);

  // Store code_verifier temporarily (in memory or DB)
  // For simplicity, we embed it in state. In production, store in DB/session.
  const combinedState = `${state}:${codeVerifier}`;

  const params = new URLSearchParams({
    client_id: github.clientId,
    redirect_uri: github.redirectUri,
    scope: 'user:email',
    state: combinedState
  });

  res.redirect(`${github.authorizeUrl}?${params.toString()}`);
});

// Handle GitHub OAuth callback
export const githubCallback = handleAsyncErr(async (req, res) => {
  const { code, state } = req.query;

  if (!code || !state) {
    return res.status(400).json({ status: 'error', message: 'Missing code or state' });
  }

  // Extract code_verifier from state
  const [requestState, codeVerifier] = state.split(':');

  // Exchange code for access token with GitHub
  const tokenResponse = await fetch(github.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      client_id: github.clientId,
      client_secret: github.clientSecret,
      code,
      redirect_uri: github.redirectUri
    })
  });

  const tokenData = await tokenResponse.json();

  if (tokenData.error) {
    return res.status(400).json({ status: 'error', message: 'GitHub authentication failed' });
  }

  // Get user info from GitHub
  const userResponse = await fetch(github.userUrl, {
    headers: {
      'Authorization': `Bearer ${tokenData.access_token}`,
      'User-Agent': 'Insighta-Labs'
    }
  });

  const githubUser = await userResponse.json();

  // Create or update user in database
  const existingUser = await sql`SELECT * FROM users WHERE github_id = ${String(githubUser.id)}`;
  let user;

  if (existingUser.length > 0) {
    // Update existing user
    const result = await sql`
      UPDATE users 
      SET username = ${githubUser.login}, 
          email = ${githubUser.email || null}, 
          avatar_url = ${githubUser.avatar_url}, 
          last_login_at = NOW() 
      WHERE github_id = ${String(githubUser.id)}
      RETURNING *
    `;
    user = result[0];
  } else {
    // Create new user (default role: analyst)
    const result = await sql`
      INSERT INTO users (id, github_id, username, email, avatar_url, role, is_active, last_login_at, created_at)
      VALUES (${uuidv7()}, ${String(githubUser.id)}, ${githubUser.login}, ${githubUser.email || null}, ${githubUser.avatar_url}, 'analyst', true, NOW(), NOW())
      RETURNING *
    `;
    user = result[0];
  }

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshTokenValue = generateRefreshToken(user);

  // Store refresh token in database
  await sql`
    INSERT INTO refresh_tokens (id, user_id, token, expires_at, is_revoked, created_at)
    VALUES (${uuidv7()}, ${user.id}, ${refreshTokenValue}, NOW() + INTERVAL '5 minutes', false, NOW())
  `;

  // Set cookies
  setAccessToken(res, accessToken);
  setRefreshToken(res, refreshTokenValue);

  // Update last login
  await sql`UPDATE users SET last_login_at = NOW() WHERE id = ${user.id}`;

  // Return user info
  res.json({
    status: 'success',
    data: {
      id: user.id,
      username: user.username,
      role: user.role,
      avatar_url: user.avatar_url
    }
  });
});

// Refresh tokens
export const refresh = handleAsyncErr(async (req, res) => {
  const oldRefreshToken = req.cookies?.refreshToken || req.body?.refresh_token;

  if (!oldRefreshToken) {
    return res.status(400).json({ status: 'error', message: 'Refresh token required' });
  }

  // Find and validate refresh token
  const tokenResult = await sql`
    SELECT * FROM refresh_tokens 
    WHERE token = ${oldRefreshToken} 
    AND is_revoked = false 
    AND expires_at > NOW()
  `;

  if (tokenResult.length === 0) {
    return res.status(401).json({ status: 'error', message: 'Invalid or expired refresh token' });
  }

  const storedToken = tokenResult[0];

  // Get user
  const userResult = await sql`SELECT * FROM users WHERE id = ${storedToken.user_id}`;
  const user = userResult[0];

  if (!user || !user.is_active) {
    return res.status(403).json({ status: 'error', message: 'Account inactive or not found' });
  }

  // Revoke old refresh token
  await sql`UPDATE refresh_tokens SET is_revoked = true WHERE id = ${storedToken.id}`;

  // Generate new tokens
  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  // Store new refresh token
  await sql`
    INSERT INTO refresh_tokens (id, user_id, token, expires_at, is_revoked, created_at)
    VALUES (${uuidv7()}, ${user.id}, ${newRefreshToken}, NOW() + INTERVAL '5 minutes', false, NOW())
  `;

  // Set new cookies
  setAccessToken(res, newAccessToken);
  setRefreshToken(res, newRefreshToken);

  res.json({
    status: 'success',
    access_token: newAccessToken,
    refresh_token: newRefreshToken
  });
});

// Logout
export const logout = handleAsyncErr(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;

  if (refreshToken) {
    // Revoke refresh token
    await sql`UPDATE refresh_tokens SET is_revoked = true WHERE token = ${refreshToken}`;
  }

  removeAccessToken(res);
  removeRefreshToken(res);

  res.json({ status: 'success', message: 'Logged out successfully' });
});

// Get current user
export const whoami = handleAsyncErr(async (req, res) => {
  res.json({
    status: 'success',
    data: {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      avatar_url: req.user.avatar_url
    }
  });
});