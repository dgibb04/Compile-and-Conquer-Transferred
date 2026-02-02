/**
 * Peer Registry Service
 * Manages peer discovery, registration, and file availability tracking
 */

import { pool } from '../../database/index.js';

/**
 * Register a peer
 */
export async function registerPeer(userId, peerId) {
  try {
    const query = `
      INSERT INTO peers (user_id, peer_id, online_status)
      VALUES ($1, $2, TRUE)
      ON CONFLICT (peer_id) DO UPDATE
      SET online_status = TRUE, last_seen = NOW()
      RETURNING id
    `;

    const result = await pool.query(query, [userId, peerId]);
    return result.rows[0].id;
  } catch (error) {
    console.error('registerPeer error:', error);
    throw error;
  }
}

/**
 * Update peer heartbeat (mark as online)
 */
export async function updatePeerHeartbeat(peerId) {
  try {
    const query = `
      UPDATE peers
      SET online_status = TRUE, last_seen = NOW()
      WHERE peer_id = $1
      RETURNING id
    `;

    const result = await pool.query(query, [peerId]);
    return result.rows.length > 0;
  } catch (error) {
    console.error('updatePeerHeartbeat error:', error);
    throw error;
  }
}

/**
 * Mark peer as offline
 */
export async function markPeerOffline(peerId) {
  try {
    const query = `
      UPDATE peers
      SET online_status = FALSE
      WHERE peer_id = $1
      RETURNING id
    `;

    const result = await pool.query(query, [peerId]);
    return result.rows.length > 0;
  } catch (error) {
    console.error('markPeerOffline error:', error);
    throw error;
  }
}

/**
 * Record that a peer has a file
 */
export async function addPeerFile(peerId, fileId) {
  try {
    // Get peer internal ID
    const peerQuery = `SELECT id FROM peers WHERE peer_id = $1`;
    const peerResult = await pool.query(peerQuery, [peerId]);

    if (peerResult.rows.length === 0) {
      throw new Error('Peer not found');
    }

    const peerInternalId = peerResult.rows[0].id;

    const query = `
      INSERT INTO peer_files (peer_id, file_id, last_updated)
      VALUES ($1, $2, NOW())
      ON CONFLICT (peer_id, file_id) DO UPDATE
      SET last_updated = NOW()
    `;

    await pool.query(query, [peerInternalId, fileId]);
    return true;
  } catch (error) {
    console.error('addPeerFile error:', error);
    throw error;
  }
}

/**
 * Remove file from peer
 */
export async function removePeerFile(peerId, fileId) {
  try {
    const peerQuery = `SELECT id FROM peers WHERE peer_id = $1`;
    const peerResult = await pool.query(peerQuery, [peerId]);

    if (peerResult.rows.length === 0) {
      throw new Error('Peer not found');
    }

    const peerInternalId = peerResult.rows[0].id;

    const query = `
      DELETE FROM peer_files
      WHERE peer_id = $1 AND file_id = $2
    `;

    await pool.query(query, [peerInternalId, fileId]);
    return true;
  } catch (error) {
    console.error('removePeerFile error:', error);
    throw error;
  }
}

/**
 * Get list of peers holding a file
 */
export async function getPeersWithFile(fileId) {
  try {
    const query = `
      SELECT p.peer_id, p.user_id, p.online_status, p.last_seen,
             u.full_name, u.email,
             pf.last_updated
      FROM peer_files pf
      INNER JOIN peers p ON pf.peer_id = p.id
      LEFT JOIN users u ON p.user_id = u.id
      WHERE pf.file_id = $1
      ORDER BY p.online_status DESC, p.last_seen DESC
    `;

    const result = await pool.query(query, [fileId]);
    return result.rows;
  } catch (error) {
    console.error('getPeersWithFile error:', error);
    throw error;
  }
}

/**
 * Get online peers
 */
export async function getOnlinePeers() {
  try {
    const query = `
      SELECT p.peer_id, p.user_id, p.last_seen,
             u.full_name, u.email
      FROM peers p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.online_status = TRUE
      ORDER BY p.last_seen DESC
    `;

    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    console.error('getOnlinePeers error:', error);
    throw error;
  }
}

/**
 * Get user's peers
 */
export async function getUserPeers(userId) {
  try {
    const query = `
      SELECT peer_id, online_status, last_seen
      FROM peers
      WHERE user_id = $1
      ORDER BY last_seen DESC
    `;

    const result = await pool.query(query, [userId]);
    return result.rows;
  } catch (error) {
    console.error('getUserPeers error:', error);
    throw error;
  }
}

/**
 * Get files from a specific peer
 */
export async function getPeerFiles(peerId) {
  try {
    const query = `
      SELECT f.id, f.filename, f.mime_type, f.owner_id, f.course_id,
             f.project_id, f.visibility, f.created_at, f.updated_at,
             u.full_name as owner_name,
             ARRAY_AGG(ft.tag) FILTER (WHERE ft.tag IS NOT NULL) as tags,
             pf.last_updated
      FROM peer_files pf
      INNER JOIN files f ON pf.file_id = f.id
      INNER JOIN peers p ON pf.peer_id = p.id
      LEFT JOIN file_tags ft ON f.id = ft.file_id
      LEFT JOIN users u ON f.owner_id = u.id
      WHERE p.peer_id = $1
      GROUP BY f.id, u.full_name, pf.last_updated
      ORDER BY f.updated_at DESC
    `;

    const result = await pool.query(query, [peerId]);
    return result.rows;
  } catch (error) {
    console.error('getPeerFiles error:', error);
    throw error;
  }
}

/**
 * Clean up offline peers (mark as offline if not seen for > 30 minutes)
 */
export async function cleanupOfflinePeers(minutesThreshold = 30) {
  try {
    const query = `
      UPDATE peers
      SET online_status = FALSE
      WHERE online_status = TRUE
        AND last_seen < NOW() - INTERVAL '${minutesThreshold} minutes'
      RETURNING peer_id
    `;

    const result = await pool.query(query);
    return result.rows.length;
  } catch (error) {
    console.error('cleanupOfflinePeers error:', error);
    throw error;
  }
}
