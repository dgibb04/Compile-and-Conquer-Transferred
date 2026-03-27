/**
 * Peer-First File Retrieval Service
 * Implements hybrid peer/server file download strategy
 */
import { API_BASE_URL } from "./config";
import { api } from "./client";
import { fetchMyGroups } from "./groups";

const lastServerFileIdsByPeer = new Map();
const lastLocalInventoryFingerprintByPeer = new Map();

/**
 * Get file with peer availability info
 * Returns list of peers holding file, prefers direct peer transfer
 */
export async function getFileWithPeerInfo(fileId) {
  try {
    // Get file details
    const fileDetails = await api(`/api/files/${fileId}/details`, {}, { useLock: false });

    // Get peers holding this file
    const peersResponse = await api(`/api/files/${fileId}/peers`, {}, { useLock: false });

    const localPeerId =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem("cc_peer_id")
        : null;
    const availablePeers = (peersResponse.peers || []).filter(
      (peer) => !localPeerId || String(peer.peer_id || "") !== String(localPeerId)
    );

    return {
      ...fileDetails,
      availablePeers,
      fallbackAvailable: true,
    };
  } catch (error) {
    console.error('Error fetching file info:', error);
    throw error;
  }
}

/**
 * Download file with peer-first strategy
 * Attempts peer transfer first, falls back to server
 */
export async function downloadFileWithPeerStrategy(fileId, fileDetails, options = {}) {
  const { allowServerFallback = true } = options;
  const peers = fileDetails?.availablePeers || [];
  const onlinePeers = peers.filter((p) => p.online_status);
  let hadPeerTransferFailure = false;

  // Try peer transfer first
  if (onlinePeers.length > 0) {
    for (const peer of onlinePeers) {
      try {
        console.log(
          `Attempting peer transfer from ${peer.peer_id} for file ${fileId}`
        );
        // Emit event to initiate WebRTC transfer
        window.dispatchEvent(
          new CustomEvent('peer-file-transfer', {
            detail: {
              fileId,
              peerId: peer.peer_id,
              fileName: fileDetails.filename,
            },
          })
        );

        // Wait for transfer (with timeout)
        const result = await waitForPeerTransfer(fileId, 30000);
        if (result) {
          console.log(`Successfully transferred file from peer`);
          return result;
        }
      } catch (error) {
        console.warn(`Peer transfer failed, trying next peer:`, error);
        hadPeerTransferFailure = true;
        continue;
      }
    }
  }

  if (!allowServerFallback) {
    if (onlinePeers.length === 0) {
      throw new Error("No live peers available for this file");
    }
    if (hadPeerTransferFailure) {
      throw new Error(
        "Live peers were discovered, but peer transfer failed or timed out"
      );
    }
    throw new Error("Peer transfer unavailable");
  }

  // Fall back to server download
  console.log('No peers available, falling back to server download');
  return downloadFileFromServer(fileId);
}

/**
 * Download file directly from server
 */
export async function downloadFileFromServer(fileId) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/files/${fileId}`, {
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const blob = await response.blob();
    return blob;
  } catch (error) {
    console.error('Server download failed:', error);
    throw error;
  }
}

/**
 * Wait for peer file transfer with timeout
 */
function waitForPeerTransfer(fileId, timeout = 30000, expectedPeerId = null) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      window.removeEventListener('peer-file-transfer-complete', handleTransferComplete);
      window.removeEventListener('peer-file-transfer-failed', handleTransferFailed);
    };

    const timeoutId = setTimeout(() => {
      cleanup();
      reject(new Error(`Peer transfer timeout for file ${fileId}`));
    }, timeout);

    const handleTransferComplete = (event) => {
      if (
        event.detail?.fileId === fileId &&
        (!expectedPeerId || event.detail?.peerId === expectedPeerId)
      ) {
        clearTimeout(timeoutId);
        cleanup();
        resolve(event.detail.blob);
      }
    };

    const handleTransferFailed = (event) => {
      if (
        event.detail?.fileId === fileId &&
        (!expectedPeerId || event.detail?.peerId === expectedPeerId)
      ) {
        clearTimeout(timeoutId);
        cleanup();
        reject(new Error(event.detail?.error || `Peer transfer failed for file ${fileId}`));
      }
    };

    window.addEventListener('peer-file-transfer-complete', handleTransferComplete);
    window.addEventListener('peer-file-transfer-failed', handleTransferFailed);
  });
}

/**
 * Register peer with backend
 */
export async function registerPeer(peerId) {
  try {
    return await api("/api/peers/register", {
      method: "POST",
      body: JSON.stringify({ peerId }),
    }, { useLock: false });
  } catch (error) {
    console.error('Peer registration error:', error);
    throw error;
  }
}

/**
 * Send peer heartbeat
 */
export async function sendPeerHeartbeat(peerId) {
  try {
    await api(`/api/peers/${peerId}/heartbeat`, {
      method: 'POST',
    }, { useLock: false });
  } catch (error) {
    console.error('Heartbeat error:', error);
    // Don't throw - heartbeat failures shouldn't break the app
  }
}

/**
 * Announce file to peer registry
 */
export async function announceFileOnPeer(peerId, fileId) {
  try {
    return await api(`/api/peers/${peerId}/files/${fileId}`, {
      method: 'POST',
    }, { useLock: false });
  } catch (error) {
    console.error('File announcement error:', error);
    throw error;
  }
}

/**
 * Remove file from peer
 */
export async function removeFileFromPeer(peerId, fileId) {
  try {
    return await api(`/api/peers/${peerId}/files/${fileId}`, {
      method: 'DELETE',
    }, { useLock: false });
  } catch (error) {
    console.error('File removal error:', error);
    throw error;
  }
}

export async function markPeerOffline(peerId) {
  try {
    await api(`/api/peers/${peerId}/offline`, {
      method: "POST",
    }, { useLock: false });
  } catch (error) {
    console.error("Mark offline error:", error);
  }
}

/**
 * Get online peers
 */
export async function getOnlinePeers() {
  try {
    return await api('/api/peers', {}, { useLock: false });
  } catch (error) {
    console.error('Fetch peers error:', error);
    throw error;
  }
}

/**
 * Get files from peer
 */
export async function getPeerFiles(peerId) {
  try {
    return await api(`/api/peers/${peerId}/files`, {}, { useLock: false });
  } catch (error) {
    console.error('Fetch peer files error:', error);
    throw error;
  }
}

export async function replacePeerInventory(peerId, items = []) {
  return api(`/api/peers/${peerId}/inventory`, {
    method: "POST",
    body: JSON.stringify({ items }),
  }, { useLock: false });
}

export async function searchPeerInventory({
  query = "",
  groupId = null,
  includePublic = true,
  limit = 200,
  offset = 0,
  excludePeerId = null,
} = {}) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (groupId) params.set("group_id", groupId);
  params.set("include_public", includePublic ? "true" : "false");
  params.set("limit", String(limit));
  params.set("offset", String(offset));
  if (excludePeerId) params.set("exclude_peer_id", String(excludePeerId));
  return api(`/api/peers/inventory/search?${params.toString()}`, {}, { useLock: false });
}

export async function getPeerAvailabilityBatch(fileIds = [], { excludePeerId = null } = {}) {
  const deduped = Array.from(
    new Set((fileIds || []).map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))
  );
  if (deduped.length === 0) return { availability: {} };
  return api("/api/files/peers/availability", {
    method: "POST",
    body: JSON.stringify({
      fileIds: deduped,
      excludePeerId: excludePeerId || null,
    }),
  }, { useLock: false });
}

function getFolderFromPath(relativePath = "") {
  if (!relativePath.includes("/")) return "";
  return relativePath.split("/").slice(0, -1).join("/");
}

function getFolderAncestors(folderPath = "") {
  const normalized = String(folderPath || "").replaceAll("\\", "/");
  if (!normalized) return [""];
  const parts = normalized.split("/").filter(Boolean);
  const ancestors = [];
  for (let i = parts.length; i >= 0; i -= 1) {
    ancestors.push(parts.slice(0, i).join("/"));
  }
  return ancestors;
}

function resolveFolderRule(folderPath, rules = []) {
  const ancestors = getFolderAncestors(folderPath);
  for (const candidate of ancestors) {
    const rule = rules.find((item) => {
      if (item.target_type !== "folder") return false;
      if (item.target_path !== candidate) return false;
      if (candidate === folderPath) return true;
      return !!item.include_children;
    });
    if (rule) return rule;
  }
  return null;
}

function extToMime(ext = "") {
  const normalized = ext.toLowerCase();
  if (normalized === ".txt") return "text/plain";
  if (normalized === ".md") return "text/markdown";
  if (normalized === ".json") return "application/json";
  if (normalized === ".pdf") return "application/pdf";
  if (normalized === ".png") return "image/png";
  if (normalized === ".jpg" || normalized === ".jpeg") return "image/jpeg";
  return normalized ? `file/${normalized.slice(1)}` : "application/octet-stream";
}

async function buildLocalPeerInventoryItems() {
  if (!window?.ccLocal?.db?.listLocalFiles) return [];

  const [localFiles, rules, groupsResponse] = await Promise.all([
    window.ccLocal.db.listLocalFiles(),
    window.ccLocal.db.listShareRules?.() || [],
    fetchMyGroups().catch(() => []),
  ]);
  const myGroups = Array.isArray(groupsResponse) ? groupsResponse : groupsResponse?.groups || [];
  const myGroupIds = myGroups.map((group) => group.id).filter(Boolean);

  return (localFiles || [])
    .map((row) => {
      const metadata = row?.metadata || {};
      const folderPath = getFolderFromPath(row.path || "");
      const rule = resolveFolderRule(folderPath, rules);
      const visibility = rule?.visibility || metadata.visibility || "private";
      if (visibility === "private") return null;

      const groupIds =
        visibility === "group"
          ? rule?.all_groups
            ? myGroupIds
            : Array.isArray(rule?.groups)
            ? rule.groups
            : []
          : [];
      if (visibility === "group" && groupIds.length === 0) return null;

      const ext = metadata.ext || "";
      const filename = row.path?.split("/").pop() || row.path;
      // share_id must be stable and unique per local file entry.
      // Using hash alone collapses different files with identical content.
      const shareId = `local:${row.path}`;

      return {
        share_id: shareId,
        filename,
        relative_path: row.path,
        mime_type: metadata.mime_type || extToMime(ext),
        size_bytes: row.size ?? null,
        file_hash: row.hash || null,
        visibility,
        group_ids: groupIds,
        metadata: {
          course_id: metadata.course_id || null,
          project_id: metadata.project_id || null,
          tags: Array.isArray(metadata.tags) ? metadata.tags : [],
        },
      };
    })
    .filter(Boolean);
}

export async function publishPeerInventoryNow(peerId, {
  announceServerFiles = true,
} = {}) {
  if (!peerId) {
    throw new Error("peerId is required");
  }

  let announcedServerCount = 0;
  let changed = false;
  if (announceServerFiles) {
    const mine = await api("/api/files/search?scope=mine&limit=500", {}, { useLock: false });
    const ids = (mine.files || []).map((f) => f.id).filter(Boolean);
    const dedupedSortedIds = Array.from(new Set(ids)).sort((a, b) => Number(a) - Number(b));
    announcedServerCount = ids.length;
    const previousIds = lastServerFileIdsByPeer.get(peerId) || [];
    const prevSet = new Set(previousIds);
    const nextSet = new Set(dedupedSortedIds);
    const additions = dedupedSortedIds.filter((id) => !prevSet.has(id));
    const removals = previousIds.filter((id) => !nextSet.has(id));

    if (additions.length > 0) {
      await announcePeerInventory(peerId, additions);
      changed = true;
    }
    if (removals.length > 0) {
      await Promise.all(
        removals.map((fileId) =>
          removeFileFromPeer(peerId, fileId).catch((err) => {
            console.warn("Failed file unannounce:", fileId, err?.message || err);
          })
        )
      );
      changed = true;
    }
    lastServerFileIdsByPeer.set(peerId, dedupedSortedIds);
  }

  const peerInventoryItems = await buildLocalPeerInventoryItems();
  const localFingerprint = JSON.stringify(
    [...peerInventoryItems]
      .sort((a, b) => String(a.share_id).localeCompare(String(b.share_id)))
      .map((item) => ({
        share_id: item.share_id,
        visibility: item.visibility,
        group_ids: [...(item.group_ids || [])].map(String).sort(),
        file_hash: item.file_hash || null,
      }))
  );
  if (localFingerprint !== lastLocalInventoryFingerprintByPeer.get(peerId)) {
    await replacePeerInventory(peerId, peerInventoryItems);
    lastLocalInventoryFingerprintByPeer.set(peerId, localFingerprint);
    changed = true;
  }

  const result = {
    peerId,
    announcedServerCount,
    announcedLocalCount: peerInventoryItems.length,
    changed,
  };

  if (changed) {
    window.dispatchEvent(
      new CustomEvent("cc:peer-inventory-published", { detail: result })
    );
  }

  return result;
}

export async function downloadFileFromSpecificPeer({
  peerId,
  fileId,
  fileName,
  requestPath = null,
  timeoutMs = 45000,
}) {
  if (!peerId || !fileId) {
    throw new Error("peerId and fileId are required");
  }

  window.dispatchEvent(
    new CustomEvent("peer-file-transfer", {
      detail: {
        fileId,
        peerId,
        fileName: fileName || `peer-file-${fileId}`,
        requestPath: requestPath || null,
      },
    })
  );

  return waitForPeerTransfer(fileId, timeoutMs, peerId);
}

/**
 * Create active session
 */
export async function createSession(roomId, peerId = null) {
  try {
    return await api('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ roomId, peerId }),
    });
  } catch (error) {
    console.error('Session creation error:', error);
    throw error;
  }
}

/**
 * End active session
 */
export async function endSession(roomId) {
  try {
    return await api(`/api/sessions/${roomId}`, {
      method: 'DELETE',
    }, { useLock: false });
  } catch (error) {
    console.error('Session end error:', error);
    throw error;
  }
}

/**
 * Get room participants
 */
export async function getRoomParticipants(roomId) {
  try {
    return await api(`/api/sessions/room/${roomId}`, {}, { useLock: false });
  } catch (error) {
    console.error('Fetch room error:', error);
    throw error;
  }
}

/**
 * Update session activity
 */
export async function updateSessionActivity(roomId) {
  try {
    await api(`/api/sessions/${roomId}/activity`, {
      method: 'POST',
    }, { useLock: false });
  } catch (error) {
    console.error('Update activity error:', error);
    // Don't throw - activity updates are non-critical
  }
}

export async function announcePeerInventory(peerId, fileIds = []) {
  const deduped = Array.from(new Set((fileIds || []).filter(Boolean)));
  await Promise.all(
    deduped.map((fileId) =>
      announceFileOnPeer(peerId, fileId).catch((err) => {
        console.warn("Failed file announce:", fileId, err?.message || err);
      })
    )
  );
}

export function startPeerPresence({
  heartbeatMs = 30000,
  announceMs = 60000,
} = {}) {
  let heartbeatTimer = null;
  let announceTimer = null;
  let activePeerId = null;
  let inventoryDirty = true;
  let lastAnnounceAt = 0;

  const isMyFilesPageOpen = () => {
    if (typeof window === "undefined") return false;
    const path = window.location.pathname || "";
    return path === "/myfiles" || path.endsWith("/myfiles");
  };

  const runAnnounce = async ({ force = false } = {}) => {
    if (!activePeerId) return;
    const now = Date.now();
    const announceBecauseMyFiles = isMyFilesPageOpen();
    const mustRefresh = force || inventoryDirty || announceBecauseMyFiles || now - lastAnnounceAt > 10 * 60 * 1000;
    if (!mustRefresh) return;

    try {
      const shouldAnnounceServer = force || inventoryDirty || announceBecauseMyFiles;
      await publishPeerInventoryNow(activePeerId, {
        announceServerFiles: shouldAnnounceServer,
      });
      inventoryDirty = false;
      lastAnnounceAt = now;
    } catch (err) {
      window.dispatchEvent(
        new CustomEvent("cc:peer-inventory-published", {
          detail: {
            peerId: activePeerId,
            error: err?.message || String(err),
          },
        })
      );
      console.warn("Inventory announce failed:", err?.message || err);
    }
  };

  const start = async (peerId) => {
    activePeerId = peerId;
    await registerPeer(peerId);
    await runAnnounce({ force: true });

    heartbeatTimer = window.setInterval(() => {
      sendPeerHeartbeat(peerId);
    }, heartbeatMs);

    announceTimer = window.setInterval(() => {
      runAnnounce();
    }, announceMs);
  };

  const stop = async () => {
    if (heartbeatTimer) window.clearInterval(heartbeatTimer);
    if (announceTimer) window.clearInterval(announceTimer);
    heartbeatTimer = null;
    announceTimer = null;

    if (activePeerId) {
      await markPeerOffline(activePeerId);
      lastServerFileIdsByPeer.delete(activePeerId);
      lastLocalInventoryFingerprintByPeer.delete(activePeerId);
    }
    activePeerId = null;
    inventoryDirty = true;
    lastAnnounceAt = 0;
  };

  const markInventoryDirty = () => {
    inventoryDirty = true;
  };

  if (typeof window !== "undefined") {
    window.addEventListener("cc:watch-folder-changed", markInventoryDirty);
    window.addEventListener("cc:peer-inventory-dirty", markInventoryDirty);
  }

  const wrappedStop = async () => {
    if (typeof window !== "undefined") {
      window.removeEventListener("cc:watch-folder-changed", markInventoryDirty);
      window.removeEventListener("cc:peer-inventory-dirty", markInventoryDirty);
    }
    await stop();
  };

  return { start, stop: wrappedStop };
}
