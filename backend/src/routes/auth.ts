import { Router } from 'express';
import { register, login, logout, refresh, me } from '../controllers/auth';
import { authenticate } from '../middleware/auth';

const router = Router();

/**
 * POST /auth/register
 * Register a new user and generate access/refresh token sets
 */
router.post('/register', register);

/**
 * POST /auth/login
 * Verify user email and password credentials, returning token sets
 */
router.post('/login', login);

/**
 * POST /auth/logout
 * Revoke and delete user session mapping from database
 */
router.post('/logout', logout);

/**
 * POST /auth/refresh
 * Rotate expired access tokens using a valid refresh token session
 */
router.post('/refresh', refresh);

/**
 * GET /auth/me
 * Retrieve the active user's identity details and profiles
 */
router.get('/me', authenticate, me);

export default router;
