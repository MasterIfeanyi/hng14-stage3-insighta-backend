// middleware/auth.js
import passport from 'passport';
import { Strategy as JwtStrategy } from 'passport-jwt';
import { accessTokenSecret } from '../config/index.js';
import sql from '../db.js';

// Extract token from cookies
const extractJwtFromCookies = (req) => {
  return req.cookies?.accessToken || null;
};

const opts = {
  jwtFromRequest: extractJwtFromCookies,
  secretOrKey: accessTokenSecret
};

passport.use(
  new JwtStrategy(opts, async (jwtPayload, done) => {
    try {
      const result = await sql`SELECT * FROM users WHERE id = ${jwtPayload.userId}`;
      const user = result[0];

      if (!user) return done(null, false);
      if (!user.is_active) return done(null, false);

      return done(null, user);
    } catch (error) {
      return done(error, false);
    }
  })
);

// Auth guard middleware
export const isLoggedIn = (req, res, next) => {
  passport.authenticate('jwt', { session: false }, (err, user) => {
    if (err) return res.status(500).json({ status: 'error', message: 'Internal server error' });
    if (!user) return res.status(401).json({ status: 'error', message: 'Authentication required' });

    req.user = user;
    next();
  })(req, res, next);
};

// Role guard middleware
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ status: 'error', message: 'Insufficient permissions' });
    }
    next();
  };
};