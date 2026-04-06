/**
 * Active Sessions Controller
 */

import {
  upsertSession,
  endSession,
  getUserSessions,
  getRoomDetails,
  canAccessRoom,
  updateSessionActivity,
  getUserRoomStats,
} from './sessions.service.js';

/**
 * POST /api/sessions
 * Create or update a session
 */
export async function upsertSessionController(req, res) {
  try {
    const userId = req.session?.user?.id;
    const { roomId, peerId } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!roomId) {
      return res.status(400).json({ error: 'roomId is required' });
    }

    const sessionId = await upsertSession(roomId, userId, peerId || null);
    return res.json({ success: true, sessionId });
  } catch (error) {
    console.error('upsertSession error:', error);
    return res.status(500).json({ error: 'Failed to create session' });
  }
}

/**
 * DELETE /api/sessions/:roomId
 * End a session
 */
export async function endSessionController(req, res) {
  try {
    const userId = req.session?.user?.id;
    const { roomId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const success = await endSession(roomId, userId);
    return res.json({ success });
  } catch (error) {
    console.error('endSession error:', error);
    return res.status(500).json({ error: 'Failed to end session' });
  }
}

/**
 * GET /api/sessions
 * Get current user's active sessions
 */
export async function getAllSessionsController(req, res) {
  try {
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const sessions = await getUserSessions(userId);
    return res.json({ sessions, count: sessions.length });
  } catch (error) {
    console.error('getAllSessions error:', error);
    return res.status(500).json({ error: 'Failed to fetch sessions' });
  }
}

/**
 * GET /api/sessions/room/:roomId
 * Get participants in a room
 */
export async function getSessionsByRoomController(req, res) {
  try {
    const userId = req.session?.user?.id;
    const { roomId } = req.params;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const allowed = await canAccessRoom(roomId, userId);
    if (!allowed) {
      return res.status(403).json({ error: 'Insufficient permissions to view this room.' });
    }

    const roomDetails = await getRoomDetails(roomId);
    return res.json(roomDetails);
  } catch (error) {
    console.error('getSessionsByRoom error:', error);
    return res.status(500).json({ error: 'Failed to fetch room sessions' });
  }
}

/**
 * GET /api/sessions/my-sessions
 * Get user's active sessions
 */
export async function getUserSessionsController(req, res) {
  try {
    const userId = req.session?.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const sessions = await getUserSessions(userId);
    return res.json({ sessions, count: sessions.length });
  } catch (error) {
    console.error('getUserSessions error:', error);
    return res.status(500).json({ error: 'Failed to fetch user sessions' });
  }
}

/**
 * POST /api/sessions/:roomId/activity
 * Update session activity
 */
export async function updateActivityController(req, res) {
  try {
    const userId = req.session?.user?.id;
    const { roomId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const success = await updateSessionActivity(roomId, userId);
    return res.json({ success });
  } catch (error) {
    console.error('updateActivity error:', error);
    return res.status(500).json({ error: 'Failed to update activity' });
  }
}

/**
 * GET /api/sessions/stats
 * Get room statistics
 */
export async function getRoomStatsController(req, res) {
  try {
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const stats = await getUserRoomStats(userId);
    return res.json(stats);
  } catch (error) {
    console.error('getRoomStats error:', error);
    return res.status(500).json({ error: 'Failed to fetch stats' });
  }
}
