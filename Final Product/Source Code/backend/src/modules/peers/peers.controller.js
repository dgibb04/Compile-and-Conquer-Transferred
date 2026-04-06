/**
 * Peer Registry Controller
 */

import {
  registerPeer,
  updatePeerHeartbeat,
  markPeerOffline,
  addPeerFile,
  removePeerFile,
  getPeersWithFile,
  getOnlinePeers,
  getUserPeers,
  getPeerFiles,
  getPeerAvailabilityForFiles,
  replacePeerInventory,
  searchPeerInventory,
  validatePeerShareAccess,
} from './peers.service.js';

/**
 * POST /api/peers/register
 * Register a new peer
 */
export async function registerPeerController(req, res) {
  try {
    const userId = req.session?.user?.id;
    const { peerId } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!peerId) {
      return res.status(400).json({ error: 'peerId is required' });
    }

    const internalId = await registerPeer(userId, peerId);
    return res.json({ success: true, internalId });
  } catch (error) {
    console.error('registerPeer error:', error);
    return res.status(500).json({ error: 'Failed to register peer' });
  }
}

/**
 * POST /api/peers/:peerId/heartbeat
 * Update peer heartbeat (keep-alive signal)
 */
export async function updateHeartbeatController(req, res) {
  try {
    const { peerId } = req.params;

    if (!peerId) {
      return res.status(400).json({ error: 'peerId is required' });
    }

    const success = await updatePeerHeartbeat(peerId);
    if (!success) {
      return res.status(404).json({ error: 'Peer not found' });
    }

    return res.json({ success: true });
  } catch (error) {
    console.error('updateHeartbeat error:', error);
    return res.status(500).json({ error: 'Failed to update heartbeat' });
  }
}

/**
 * POST /api/peers/:peerId/offline
 * Mark peer as offline
 */
export async function markOfflineController(req, res) {
  try {
    const { peerId } = req.params;

    if (!peerId) {
      return res.status(400).json({ error: 'peerId is required' });
    }

    const success = await markPeerOffline(peerId);
    if (!success) {
      return res.status(404).json({ error: 'Peer not found' });
    }

    return res.json({ success: true });
  } catch (error) {
    console.error('markOffline error:', error);
    return res.status(500).json({ error: 'Failed to mark peer offline' });
  }
}

/**
 * POST /api/peers/:peerId/files/:fileId
 * Record that a peer has a file
 */
export async function addPeerFileController(req, res) {
  try {
    const { peerId, fileId } = req.params;

    if (!peerId || !fileId) {
      return res.status(400).json({ error: 'peerId and fileId are required' });
    }

    await addPeerFile(peerId, fileId);
    return res.json({ success: true });
  } catch (error) {
    if (error.message === 'Peer not found') {
      return res.status(404).json({ error: 'Peer not found' });
    }
    console.error('addPeerFile error:', error);
    return res.status(500).json({ error: 'Failed to add file to peer' });
  }
}

/**
 * DELETE /api/peers/:peerId/files/:fileId
 * Remove file from peer
 */
export async function removePeerFileController(req, res) {
  try {
    const { peerId, fileId } = req.params;

    if (!peerId || !fileId) {
      return res.status(400).json({ error: 'peerId and fileId are required' });
    }

    await removePeerFile(peerId, fileId);
    return res.json({ success: true });
  } catch (error) {
    if (error.message === 'Peer not found') {
      return res.status(404).json({ error: 'Peer not found' });
    }
    console.error('removePeerFile error:', error);
    return res.status(500).json({ error: 'Failed to remove file from peer' });
  }
}

/**
 * GET /api/files/:fileId/peers
 * Get list of peers holding a specific file
 */
export async function getPeersWithFileController(req, res) {
  try {
    const fileId = req.params.fileId || req.params.id;

    if (!fileId) {
      return res.status(400).json({ error: 'fileId is required' });
    }

    const peers = await getPeersWithFile(fileId);
    return res.json({ peers, count: peers.length });
  } catch (error) {
    console.error('getPeersWithFile error:', error);
    return res.status(500).json({ error: 'Failed to fetch peers' });
  }
}

/**
 * GET /api/peers
 * Get all online peers
 */
export async function getOnlinePeersController(req, res) {
  try {
    const peers = await getOnlinePeers();
    return res.json({ peers, count: peers.length });
  } catch (error) {
    console.error('getOnlinePeers error:', error);
    return res.status(500).json({ error: 'Failed to fetch online peers' });
  }
}

/**
 * GET /api/peers/my-peers
 * Get current user's peers
 */
export async function getUserPeersController(req, res) {
  try {
    const userId = req.session?.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const peers = await getUserPeers(userId);
    return res.json({ peers, count: peers.length });
  } catch (error) {
    console.error('getUserPeers error:', error);
    return res.status(500).json({ error: 'Failed to fetch user peers' });
  }
}

/**
 * GET /api/peers/:peerId/files
 * Get all files from a specific peer
 */
export async function getPeerFilesController(req, res) {
  try {
    const { peerId } = req.params;

    if (!peerId) {
      return res.status(400).json({ error: 'peerId is required' });
    }

    const files = await getPeerFiles(peerId);
    return res.json({ files, count: files.length });
  } catch (error) {
    console.error('getPeerFiles error:', error);
    return res.status(500).json({ error: 'Failed to fetch peer files' });
  }
}

/**
 * POST /api/peers/:peerId/inventory
 * Replace announced local/shared inventory for a peer
 */
export async function replacePeerInventoryController(req, res) {
  try {
    const userId = req.session?.user?.id;
    const { peerId } = req.params;
    const { items = [] } = req.body || {};

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    if (!peerId) {
      return res.status(400).json({ error: "peerId is required" });
    }

    await replacePeerInventory(peerId, userId, Array.isArray(items) ? items : []);
    return res.json({ success: true, count: Array.isArray(items) ? items.length : 0 });
  } catch (error) {
    if (error.message === "Unauthorized peer inventory update") {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    if (error.message === "Peer not found") {
      return res.status(404).json({ error: "Peer not found" });
    }
    console.error("replacePeerInventory error:", error);
    return res.status(500).json({ error: "Failed to update peer inventory" });
  }
}

/**
 * GET /api/peers/inventory/search
 * Search live peer inventory scoped by public/group visibility
 */
export async function searchPeerInventoryController(req, res) {
  try {
    const userId = req.session?.user?.id;
    const {
      q = "",
      group_id = null,
      limit = 100,
      offset = 0,
      include_public = "true",
      exclude_peer_id = "",
    } = req.query;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const files = await searchPeerInventory(userId, {
      q,
      groupId: group_id,
      limit: Number(limit) || 100,
      offset: Number(offset) || 0,
      includePublic: include_public !== "false",
      excludePeerId: exclude_peer_id || null,
    });

    return res.json({ files, count: files.length });
  } catch (error) {
    console.error("searchPeerInventory error:", error);
    return res.status(500).json({ error: "Failed to search peer inventory" });
  }
}

/**
 * POST /api/files/peers/availability
 * Batch peer availability by file ID
 */
export async function getPeerAvailabilityBatchController(req, res) {
  try {
    const { fileIds = [], excludePeerId = null } = req.body || {};
    const availability = await getPeerAvailabilityForFiles(
      Array.isArray(fileIds) ? fileIds : [],
      excludePeerId || null
    );
    return res.json({ availability });
  } catch (error) {
    console.error("getPeerAvailabilityBatch error:", error);
    return res.status(500).json({ error: "Failed to fetch peer availability" });
  }
}

/**
 * POST /api/peers/access-check
 * Validate whether a requesting peer is currently allowed to access a share
 */
export async function validatePeerShareAccessController(req, res) {
  try {
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const {
      requesterPeerId,
      ownerPeerId = null,
      shareId = null,
      visibility = null,
      groupIds = [],
    } = req.body || {};

    if (!requesterPeerId) {
      return res.status(400).json({ error: "requesterPeerId is required" });
    }

    const result = await validatePeerShareAccess({
      requesterPeerId,
      ownerPeerId,
      shareId,
      visibility,
      groupIds,
    });

    return res.json(result);
  } catch (error) {
    console.error("validatePeerShareAccess error:", error);
    return res.status(500).json({ error: "Failed to validate peer access" });
  }
}
