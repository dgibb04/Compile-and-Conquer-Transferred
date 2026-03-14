/**
 * @fileoverview Peer Registry and Discovery Service
 *
 * Manages P2P network participant tracking, availability status, and shared file inventory.
 * Peers are desktop clients or mobile instances that:
 * - Register with the server when online
 * - Send heartbeats to maintain "online" status
 * - Announce files they're sharing (P2P inventory)
 * - Are automatically marked offline if heartbeat not received in 120 seconds
 *
 * Architecture:
 * - Peers table: Core peer metadata (user_id, peer_id, online_status, last_seen)
 * - Peer_shared_files table: Files peer is announcing for P2P transfer
 * - Peer inventory: What each peer is offering to share
 *
 * Use Cases:
 * 1. Peer Discovery: Find peers sharing a specific file
 * 2. Availability Check: Verify if file is available from peer
 * 3. Presence Tracking: Know which users are online
 * 4. File Transfer: Enable P2P downloads directly from peers
 *
 * @module peers.service
 */

import { pool } from '../../database/index.js';

/**
 * Tracks whether peer inventory tables have been initialized.
 * @type {boolean}
 * @private
 */
let inventoryTablesEnsured = false;

/**
 * Peer freshness interval. Peers offline > 120 seconds are considered offline.
 * @type {string}
 * @private
 */
const PEER_FRESHNESS_INTERVAL = "120 seconds";

/**
 * Ensure peer inventory tables exist (create if not exists).
 *
 * Initializes tables for tracking files peers are sharing.
 * Only runs once per process lifetime.
 *
 * Tables Created:
 * - peer_shared_files: Files announced by peer for P2P sharing
 *   - peer_id: References peers table
 *   - share_id: Unique identifier for this share
 *   - visibility: 'public' or 'group'
 *   - group_ids: Array of group IDs this file is shared with
 *
 * @async
 * @returns {Promise<void>}
 * @private
 */
async function ensurePeerInventoryTables() {
  if (inventoryTablesEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS peer_shared_files (
      id SERIAL PRIMARY KEY,
      peer_id UUID NOT NULL REFERENCES peers(id) ON DELETE CASCADE,
      share_id TEXT NOT NULL,
      filename TEXT NOT NULL,
      relative_path TEXT NOT NULL,
      mime_type TEXT,
      size_bytes BIGINT,
      file_hash TEXT,
      visibility TEXT NOT NULL CHECK (visibility IN ('public', 'group')),
      group_ids UUID[] NOT NULL DEFAULT '{}',
      metadata JSONB,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(peer_id, share_id)
    );
    CREATE INDEX IF NOT EXISTS idx_peer_shared_files_peer ON peer_shared_files(peer_id);
    CREATE INDEX IF NOT EXISTS idx_peer_shared_files_visibility ON peer_shared_files(visibility);
    CREATE INDEX IF NOT EXISTS idx_peer_shared_files_groups ON peer_shared_files USING GIN(group_ids);
  `);
  inventoryTablesEnsured = true;
}

/**
 * Register or update a peer (desktop/mobile client instance).
 *
 * Called when peer connects to network. Creates peer record if new,
 * or updates existing record to mark as online.
 *
 * @async
 * @param {number} userId - Database user ID
 * @param {string} peerId - Unique peer identifier (e.g., crypto.randomUUID())
 *
 * @returns {Promise<number>} Peer database ID
 * @throws {Error} Database error
 *
 * @example
 * const peerId = crypto.randomUUID();
 * const peerDbId = await registerPeer(userId, peerId);
 * // Now peer is registered and visible to other users
 */
export async function registerPeer(userId, peerId) {
  try {
    const query = `
      INSERT INTO peers (user_id, peer_id, online_status)
      VALUES ($1, $2, TRUE)
      ON CONFLICT (peer_id) DO UPDATE
      SET user_id = EXCLUDED.user_id,
          online_status = TRUE,
          last_seen = NOW()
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
 * Update peer heartbeat (mark peer as online).
 *
 * Called periodically by client (e.g., every 30 seconds) to keep peer
 * marked as online. If heartbeat not received within 120 seconds,
 * peer is automatically marked offline.
 *
 * @async
 * @param {string} peerId - Unique peer identifier
 *
 * @returns {Promise<boolean>} True if peer found and updated, false if not found
 * @throws {Error} Database error
 *
 * @example
 * // Client sends heartbeat periodically
 * setInterval(() => {
 *   await updatePeerHeartbeat(peerId);
 * }, 30000);  // Every 30 seconds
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
        AND p.online_status = TRUE
        AND p.last_seen > NOW() - INTERVAL '${PEER_FRESHNESS_INTERVAL}'
      ORDER BY p.online_status DESC, p.last_seen DESC
    `;

    const result = await pool.query(query, [fileId]);
    return result.rows;
  } catch (error) {
    console.error('getPeersWithFile error:', error);
    throw error;
  }
}

export async function getPeerAvailabilityForFiles(fileIds = [], excludePeerId = null) {
  const dedupedIds = Array.from(
    new Set((fileIds || []).map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))
  );
  if (dedupedIds.length === 0) return {};

  const params = [dedupedIds];
  let whereExclude = "";
  if (excludePeerId) {
    whereExclude = "AND p.peer_id <> $2";
    params.push(excludePeerId);
  }

  const query = `
    SELECT
      pf.file_id,
      COUNT(*) FILTER (WHERE p.online_status = TRUE) AS live_count
    FROM peer_files pf
    INNER JOIN peers p ON p.id = pf.peer_id
    WHERE pf.file_id = ANY($1::int[])
      AND p.last_seen > NOW() - INTERVAL '${PEER_FRESHNESS_INTERVAL}'
    ${whereExclude}
    GROUP BY pf.file_id
  `;

  const result = await pool.query(query, params);
  const counts = {};
  for (const row of result.rows) {
    counts[String(row.file_id)] = Number(row.live_count) || 0;
  }
  for (const id of dedupedIds) {
    if (!(String(id) in counts)) counts[String(id)] = 0;
  }
  return counts;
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
        AND p.last_seen > NOW() - INTERVAL '${PEER_FRESHNESS_INTERVAL}'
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

export async function replacePeerInventory(peerId, userId, items = []) {
  await ensurePeerInventoryTables();

  const peerResult = await pool.query(
    "SELECT id, user_id FROM peers WHERE peer_id = $1",
    [peerId]
  );
  if (peerResult.rows.length === 0) {
    throw new Error("Peer not found");
  }
  if (peerResult.rows[0].user_id !== userId) {
    throw new Error("Unauthorized peer inventory update");
  }
  const peerInternalId = peerResult.rows[0].id;

  await pool.query("BEGIN");
  try {
    await pool.query("DELETE FROM peer_shared_files WHERE peer_id = $1", [peerInternalId]);

    const upsertQuery = `
      INSERT INTO peer_shared_files (
        peer_id,
        share_id,
        filename,
        relative_path,
        mime_type,
        size_bytes,
        file_hash,
        visibility,
        group_ids,
        metadata,
        updated_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())
      ON CONFLICT (peer_id, share_id) DO UPDATE SET
        filename = EXCLUDED.filename,
        relative_path = EXCLUDED.relative_path,
        mime_type = EXCLUDED.mime_type,
        size_bytes = EXCLUDED.size_bytes,
        file_hash = EXCLUDED.file_hash,
        visibility = EXCLUDED.visibility,
        group_ids = EXCLUDED.group_ids,
        metadata = EXCLUDED.metadata,
        updated_at = NOW()
    `;

    const dedupedByShareId = new Map();
    for (const rawItem of items) {
      const item = rawItem || {};
      const visibility = String(item.visibility || "").trim().toLowerCase();
      if (visibility !== "public" && visibility !== "group") continue;

      const shareId = String(item.share_id || "").trim();
      const filename = String(item.filename || "").trim();
      const relativePath = String(item.relative_path || "").trim();
      if (!shareId || !filename || !relativePath) continue;

      const groupIds = Array.isArray(item.group_ids)
        ? item.group_ids.filter(Boolean)
        : [];

      dedupedByShareId.set(shareId, [
        peerInternalId,
        shareId,
        filename,
        relativePath,
        item.mime_type || null,
        Number.isFinite(item.size_bytes) ? Math.max(0, item.size_bytes) : null,
        item.file_hash || null,
        visibility,
        groupIds,
        item.metadata ? JSON.stringify(item.metadata) : null,
      ]);
    }

    for (const params of dedupedByShareId.values()) {
      await pool.query(upsertQuery, params);
    }

    await pool.query("COMMIT");
    return true;
  } catch (error) {
    await pool.query("ROLLBACK");
    throw error;
  }
}

export async function searchPeerInventory(userId, {
  q = "",
  groupId = null,
  limit = 100,
  offset = 0,
  includePublic = true,
  excludePeerId = null,
} = {}) {
  await ensurePeerInventoryTables();

  const safeLimit = Math.max(1, Math.min(500, Number(limit) || 100));
  const safeOffset = Math.max(0, Number(offset) || 0);

  const userGroupsResult = await pool.query(
    "SELECT group_id FROM group_members WHERE user_id = $1",
    [userId]
  );
  const userGroupIds = userGroupsResult.rows.map((row) => row.group_id);
  const requestedGroupAllowed =
    !groupId || userGroupIds.some((id) => String(id) === String(groupId));

  const where = [
    "p.online_status = TRUE",
    `p.last_seen > NOW() - INTERVAL '${PEER_FRESHNESS_INTERVAL}'`,
  ];
  const params = [];
  let paramIndex = 1;

  if (q) {
    where.push(`(psf.filename ILIKE $${paramIndex} OR psf.relative_path ILIKE $${paramIndex})`);
    params.push(`%${q}%`);
    paramIndex += 1;
  }

  if (excludePeerId) {
    where.push(`p.peer_id <> $${paramIndex}`);
    params.push(excludePeerId);
    paramIndex += 1;
  }

  const visibilityClauses = [];
  if (includePublic) {
    visibilityClauses.push("psf.visibility = 'public'");
  }
  if (groupId && requestedGroupAllowed) {
    visibilityClauses.push(`(psf.visibility = 'group' AND $${paramIndex} = ANY(psf.group_ids))`);
    params.push(groupId);
    paramIndex += 1;
  } else if (userGroupIds.length > 0) {
    visibilityClauses.push(`(psf.visibility = 'group' AND psf.group_ids && $${paramIndex}::uuid[])`);
    params.push(userGroupIds);
    paramIndex += 1;
  }

  if (visibilityClauses.length === 0) {
    return [];
  }

  where.push(`(${visibilityClauses.join(" OR ")})`);

  params.push(safeLimit, safeOffset);
  const result = await pool.query(
    `
      SELECT
        psf.share_id,
        psf.filename,
        psf.relative_path,
        psf.mime_type,
        psf.size_bytes,
        psf.file_hash,
        psf.visibility,
        psf.group_ids,
        psf.metadata,
        psf.updated_at,
        p.peer_id,
        p.user_id,
        p.last_seen,
        u.full_name,
        u.email
      FROM peer_shared_files psf
      INNER JOIN peers p ON p.id = psf.peer_id
      LEFT JOIN users u ON u.id = p.user_id
      WHERE ${where.join(" AND ")}
      ORDER BY psf.updated_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `,
    params
  );

  return result.rows.map((row) => ({
    share_id: row.share_id,
    filename: row.filename,
    relative_path: row.relative_path,
    mime_type: row.mime_type,
    size_bytes: row.size_bytes ? Number(row.size_bytes) : null,
    file_hash: row.file_hash,
    visibility: row.visibility,
    group_ids: row.group_ids || [],
    metadata: row.metadata || null,
    updated_at: row.updated_at,
    peer_id: row.peer_id,
    user_id: row.user_id,
    owner_name: row.full_name,
    owner_email: row.email,
    online_status: true,
    last_seen: row.last_seen,
  }));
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

export async function validatePeerShareAccess({
  requesterPeerId,
  ownerPeerId = null,
  shareId = null,
  visibility = null,
  groupIds = [],
} = {}) {
  const requester = await pool.query(
    "SELECT user_id FROM peers WHERE peer_id = $1 AND online_status = TRUE",
    [requesterPeerId]
  );
  if (requester.rows.length === 0) {
    return { allowed: false, reason: "Requester peer is offline or unknown" };
  }
  const requesterUserId = requester.rows[0].user_id;

  let resolvedVisibility = visibility ? String(visibility).toLowerCase() : null;
  let resolvedGroupIds = Array.isArray(groupIds) ? groupIds.filter(Boolean) : [];

  if ((!resolvedVisibility || !["public", "group"].includes(resolvedVisibility)) && ownerPeerId && shareId) {
    const shareResult = await pool.query(
      `
        SELECT psf.visibility, psf.group_ids
        FROM peer_shared_files psf
        INNER JOIN peers p ON p.id = psf.peer_id
        WHERE p.peer_id = $1 AND psf.share_id = $2
        LIMIT 1
      `,
      [ownerPeerId, shareId]
    );

    if (shareResult.rows.length === 0) {
      return { allowed: false, reason: "Share not found or no longer announced" };
    }

    resolvedVisibility = String(shareResult.rows[0].visibility || "").toLowerCase();
    resolvedGroupIds = Array.isArray(shareResult.rows[0].group_ids)
      ? shareResult.rows[0].group_ids
      : [];
  }

  if (resolvedVisibility === "public") {
    return { allowed: true, reason: "Public share" };
  }

  if (resolvedVisibility !== "group") {
    return { allowed: false, reason: "Share is private or invalid" };
  }

  if (resolvedGroupIds.length === 0) {
    return { allowed: false, reason: "Group share has no allowed groups" };
  }

  const membership = await pool.query(
    `
      SELECT 1
      FROM group_members
      WHERE user_id = $1
        AND group_id = ANY($2::uuid[])
      LIMIT 1
    `,
    [requesterUserId, resolvedGroupIds]
  );

  if (membership.rows.length === 0) {
    return { allowed: false, reason: "Requester does not belong to required groups" };
  }

  return { allowed: true, reason: "Group membership verified" };
}
