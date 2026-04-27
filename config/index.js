// config/index.js
import 'dotenv/config';

export const port = process.env.PORT || 3000;
export const databaseUrl = process.env.DATABASE_URL;

export const github = {
  clientId: process.env.GITHUB_CLIENT_ID,
  clientSecret: process.env.GITHUB_CLIENT_SECRET,
  authorizeUrl: 'https://github.com/login/oauth/authorize',
  tokenUrl: 'https://github.com/login/oauth/access_token',
  userUrl: 'https://api.github.com/user',
  redirectUri: `${process.env.BACKEND_URL}/auth/github/callback`
};

export const accessTokenSecret = process.env.JWT_ACCESS_SECRET;
export const refreshTokenSecret = process.env.JWT_REFRESH_SECRET;