/**
 * Active Sessions Service
 * Manages and tracks active collaboration sessions
 */

import { pool } from '../../database/index.js';

/**
 * Create or update an active session
 */
export async function upsertSession(roomId, userId, peerId = null) {
  try {
    // First, try to find existing session
    const checkQuery = `
      SELECT id FROM active_sessions
      WHERE room_id = $1 AND user_id = $2
    `;
    const checkResult = await pool.query(checkQuery, [roomId, userId]);

    if (checkResult.rows.length > 0) {
      // Update existing session
      const updateQuery = `
        UPDATE active_sessions
        SET last_activity = NOW(), peer_id = $3
        WHERE room_id = $1 AND user_id = $2
        RETURNING id
      `;
      const result = await pool.query(updateQuery, [roomId, userId, peerId]);
      return result.rows[0].id;
    } else {
      // Create new session
      const insertQuery = `
        INSERT INTO active_sessions (room_id, user_id, peer_id, started_at, last_activity)
        VALUES ($1, $2, $3, NOW(), NOW())
        RETURNING id
      `;
      const result = await pool.query(insertQuery, [roomId, userId, peerId]);
      return result.rows[0].id;
    }
  } catch (error) {
    console.error('upsertSession error:', error);
    throw error;
  }
}

/**
 * End a session
 */
export async function endSession(roomId, userId) {
  try {
    const query = `
      DELETE FROM active_sessions
      WHERE room_id = $1 AND user_id = $2
      RETURNING id
    `;

    const result = await pool.query(query, [roomId, userId]);
    return result.rows.length > 0;
  } catch (error) {
    console.error('endSession error:', error);
    throw error;
  }
}

/**
 * Get all active sessions
 */
export async function getAllSessions(limit = 100, offset = 0) {
  try {
    const query = `
      SELECT s.id, s.room_id, s.user_id, s.peer_id, s.started_at, s.last_activity,
             u.full_name, u.email
      FROM active_sessions s
      LEFT JOIN users u ON s.user_id = u.id
      ORDER BY s.last_activity DESC
      LIMIT $1 OFFSET $2
    `;

    const result = await pool.query(query, [limit, offset]);
    return result.rows;
  } catch (error) {
    console.error('getAllSessions error:', error);
    throw error;
  }
}

/**
 * Get sessions for a specific room
 */
export async function getSessionsByRoom(roomId) {
  try {
    const query = `
      SELECT s.id, s.user_id, s.peer_id, s.started_at, s.last_activity,
             u.full_name, u.email
      FROM active_sessions s
      LEFT JOIN users u ON s.user_id = u.id
      WHERE s.room_id = $1
      ORDER BY s.started_at ASC
    `;

    const result = await pool.query(query, [roomId]);
    return result.rows;
  } catch (error) {
    console.error('getSessionsByRoom error:', error);
    throw error;
  }
}

/**
 * Get user's active sessions
 */
export async function getUserSessions(userId) {
  try {
    const query = `
      SELECT s.id, s.room_id, s.peer_id, s.started_at, s.last_activity
      FROM active_sessions s
      WHERE s.user_id = $1
      ORDER BY s.last_activity DESC
    `;

    const result = await pool.query(query, [userId]);
    return result.rows;
  } catch (error) {
    console.error('getUserSessions error:', error);
    throw error;
  }
}

/**
 * Get room details with participants
 */
export async function getRoomDetails(roomId) {
  try {
    const query = `
      SELECT s.id, s.user_id, s.peer_id, s.started_at, s.last_activity,
             u.full_name, u.email, u.role, p.online_status
      FROM active_sessions s
      LEFT JOIN users u ON s.user_id = u.id
      LEFT JOIN peers p ON s.peer_id = p.id
      WHERE s.room_id = $1
      ORDER BY s.started_at ASC
    `;

    const result = await pool.query(query, [roomId]);
    return {
      roomId,
      participants: result.rows,
      count: result.rows.length,
      isActive: result.rows.length > 0,
    };
  } catch (error) {
    console.error('getRoomDetails error:', error);
    throw error;
  }
}

/**
 * Check whether user can access room presence details.
 * Access is allowed if user currently has a session in the room
 * or is a member of a group with the same id as roomId.
 */
export async function canAccessRoom(roomId, userId) {
  try {
    const activeSession = await pool.query(
      `
        SELECT 1
        FROM active_sessions
        WHERE room_id = $1 AND user_id = $2
        LIMIT 1
      `,
      [roomId, userId]
    );
    if (activeSession.rowCount > 0) {
      return true;
    }

    const groupMembership = await pool.query(
      `
        SELECT 1
        FROM group_members
        WHERE group_id = $1 AND user_id = $2
        LIMIT 1
      `,
      [roomId, userId]
    );
    return groupMembership.rowCount > 0;
  } catch (error) {
    console.error('canAccessRoom error:', error);
    return false;
  }
}

/**
 * Update session activity timestamp
 */
export async function updateSessionActivity(roomId, userId) {
  try {
    const query = `
      UPDATE active_sessions
      SET last_activity = NOW()
      WHERE room_id = $1 AND user_id = $2
      RETURNING id
    `;

    const result = await pool.query(query, [roomId, userId]);
    return result.rows.length > 0;
  } catch (error) {
    console.error('updateSessionActivity error:', error);
    throw error;
  }
}

/**
 * Clean up stale sessions (no activity for > 60 minutes)
 */
export async function cleanupStaleSessions(minutesThreshold = 60) {
  try {
    const query = `
      DELETE FROM active_sessions
      WHERE last_activity < NOW() - INTERVAL '${minutesThreshold} minutes'
      RETURNING id
    `;

    const result = await pool.query(query);
    return result.rows.length;
  } catch (error) {
    console.error('cleanupStaleSessions error:', error);
    throw error;
  }
}

/**
 * Get room statistics
 */
export async function getRoomStats() {
  try {
    const query = `
      SELECT 
        COUNT(DISTINCT room_id) as active_rooms,
        COUNT(DISTINCT user_id) as active_users,
        COUNT(*) as total_sessions,
        MIN(started_at) as oldest_session,
        MAX(last_activity) as latest_activity
      FROM active_sessions
    `;

    const result = await pool.query(query);
    return result.rows[0];
  } catch (error) {
    console.error('getRoomStats error:', error);
    throw error;
  }
}

/**
 * Get session statistics scoped to the current user.
 */
export async function getUserRoomStats(userId) {
  try {
    const query = `
      SELECT
        COUNT(DISTINCT room_id) as active_rooms,
        COUNT(*) as total_sessions,
        MIN(started_at) as oldest_session,
        MAX(last_activity) as latest_activity
      FROM active_sessions
      WHERE user_id = $1
    `;

    const result = await pool.query(query, [userId]);
    const row = result.rows[0] || {};
    return {
      active_rooms: Number(row.active_rooms || 0),
      active_users: 1,
      total_sessions: Number(row.total_sessions || 0),
      oldest_session: row.oldest_session || null,
      latest_activity: row.latest_activity || null,
    };
  } catch (error) {
    console.error('getUserRoomStats error:', error);
    throw error;
  }
}
