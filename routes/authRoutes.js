// routes/authRoutes.js
import { Router } from 'express';
import { githubLogin, githubCallback, refresh, logout, whoami } from '../controllers/authController.js';
import { isLoggedIn } from '../middleware/auth.js';

const router = Router();

router.get('/github', githubLogin);
router.get('/github/callback', githubCallback);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', isLoggedIn, whoami);

export default router;