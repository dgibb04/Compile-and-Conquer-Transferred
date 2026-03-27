import express from 'express';
import {
  upsertSessionController,
  endSessionController,
  getAllSessionsController,
  getSessionsByRoomController,
  getUserSessionsController,
  updateActivityController,
  getRoomStatsController,
} from './sessions.controller.js';
import { requireAuth } from '../../middleware/rolePermissions.js';

const router = express.Router();

/**
 * POST /api/sessions
 * Create or update a session
 * Requires: authentication
 */
router.post('/', requireAuth, upsertSessionController);

/**
 * DELETE /api/sessions/:roomId
 * End a session
 * Requires: authentication
 */
router.delete('/:roomId', requireAuth, endSessionController);

/**
 * GET /api/sessions
 * Get current user's sessions (resource scoped)
 */
router.get('/', requireAuth, getAllSessionsController);

/**
 * GET /api/sessions/my-sessions
 * Get current user's sessions
 * Requires: authentication
 */
router.get('/my-sessions', requireAuth, getUserSessionsController);

/**
 * GET /api/sessions/room/:roomId
 * Get participants in a room
 */
router.get('/room/:roomId', requireAuth, getSessionsByRoomController);

/**
 * GET /api/sessions/stats
 * Get current user's room statistics
 */
router.get('/stats', requireAuth, getRoomStatsController);

/**
 * POST /api/sessions/:roomId/activity
 * Update session activity
 * Requires: authentication
 */
router.post('/:roomId/activity', requireAuth, updateActivityController);

export default router;
