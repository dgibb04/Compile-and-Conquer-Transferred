import { API_BASE_URL } from "./config";
import { P2PConnectionManager, P2PFileTransfer } from "./p2pConnectionManager";
import { api } from "./client";
import { fetchMyGroups } from "./groups";

let activeBridge = null;

function decodeMessage(raw) {
  if (!raw) return null;
  try {
    if (typeof raw === "string") return JSON.parse(raw);
    if (raw instanceof Uint8Array) {
      return JSON.parse(new TextDecoder().decode(raw));
    }
    return raw;
  } catch {
    return null;
  }
}

function waitForPeerConnection(manager, peerId, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const current = manager.getConnectionStatus(peerId);
    if (current?.connected) {
      resolve();
      return;
    }

    const timeout = window.setTimeout(() => {
      manager.removeListener("peer-connected", onConnected);
      reject(new Error(`Timed out connecting to peer ${peerId}`));
    }, timeoutMs);

    const onConnected = (event) => {
      if (event?.peerId !== peerId) return;
      window.clearTimeout(timeout);
      manager.removeListener("peer-connected", onConnected);
      resolve();
    };

    manager.on("peer-connected", onConnected);
  });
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

async function getCurrentLocalShareAccess(relativePath) {
  if (!window?.ccLocal?.db?.listShareRules) {
    return { visibility: "private", groupIds: [] };
  }

  const rules = await window.ccLocal.db.listShareRules();
  const folderPath = getFolderFromPath(relativePath || "");
  const rule = resolveFolderRule(folderPath, rules || []);
  const visibility = rule?.visibility || "private";
  if (visibility !== "group") {
    return { visibility, groupIds: [] };
  }

  if (rule?.all_groups) {
    const groupsResponse = await fetchMyGroups().catch(() => []);
    const groups = Array.isArray(groupsResponse)
      ? groupsResponse
      : groupsResponse?.groups || [];
    return {
      visibility: "group",
      groupIds: groups.map((group) => group.id).filter(Boolean),
    };
  }

  return {
    visibility: "group",
    groupIds: Array.isArray(rule?.groups) ? rule.groups : [],
  };
}

async function verifyRequesterAccess({
  localPeerId,
  requesterPeerId,
  shareId,
  requestPath = null,
}) {
  if (!requestPath) {
    // For server-backed files, keep current behavior and rely on transfer confirmation.
    return { allowed: true, reason: "No local path provided" };
  }

  const access = await getCurrentLocalShareAccess(requestPath);
  if (!access || access.visibility === "private") {
    return { allowed: false, reason: "Local rule currently private" };
  }

  return api(
    "/api/peers/access-check",
    {
      method: "POST",
      body: JSON.stringify({
        requesterPeerId,
        ownerPeerId: localPeerId,
        shareId: shareId || null,
        visibility: access.visibility,
        groupIds: access.groupIds || [],
      }),
    },
    { useLock: false, timeoutMs: 8000 }
  );
}

async function shouldApproveTransferRequest({ requesterPeerId, fileName, requestPath }) {
  const label = fileName || requestPath || "requested file";
  return window.confirm(
    `Peer ${requesterPeerId} requested "${label}". Send this file now?`
  );
}

async function fetchFileBlob(fileId) {
  const response = await fetch(`${API_BASE_URL}/api/files/${fileId}`, {
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error(`Failed to read file ${fileId} for peer transfer`);
  }
  return response.blob();
}

async function readLocalBlob(relativePath, mimeType = "application/octet-stream") {
  if (!relativePath) {
    throw new Error("relative path is required");
  }
  if (!window?.ccLocal?.files?.readBuffer) {
    throw new Error("Local file bridge unavailable for peer seeding");
  }
  const bytes = await window.ccLocal.files.readBuffer(relativePath);
  return new Blob([new Uint8Array(bytes)], { type: mimeType });
}

function createTransferBridge(peerId) {
  const manager = new P2PConnectionManager();
  const transfer = new P2PFileTransfer(manager);
  const pendingRequests = new Map(); // transferId -> { peerId, fileId }

  const onPeerData = async ({ peerId: remotePeerId, data }) => {
    const message = decodeMessage(data);
    if (!message || message.type !== "file-request") return;

    const fileId = message.fileId;
    const requestPath = message.requestPath || null;
    if (!fileId) return;

    try {
      const accessResult = await verifyRequesterAccess({
        localPeerId: peerId,
        requesterPeerId: remotePeerId,
        shareId: fileId,
        requestPath,
      });
      if (!accessResult?.allowed) {
        throw new Error(accessResult?.reason || "Requester lacks permission");
      }

      const approved = await shouldApproveTransferRequest({
        requesterPeerId: remotePeerId,
        fileName: message.fileName,
        requestPath,
      });
      if (!approved) {
        throw new Error("Transfer declined by sender");
      }

      const blob = requestPath
        ? await readLocalBlob(requestPath, message.mimeType || undefined)
        : await fetchFileBlob(fileId);
      const transferFile = new File(
        [blob],
        message.fileName || `peer-file-${fileId}`,
        { type: blob.type || "application/octet-stream" }
      );
      Object.defineProperty(transferFile, "id", {
        configurable: true,
        value: fileId,
      });
      await transfer.sendFile(remotePeerId, transferFile, {
        transferId: message.transferId || undefined,
      });
    } catch (error) {
      try {
        manager.sendToPeer(remotePeerId, {
          type: "file-error",
          transferId: message.transferId || `request-${fileId}`,
          error: error?.message || "Unable to seed requested file",
        });
      } catch {
        // ignore second-order send failures
      }
    }
  };

  const onFileOffer = async (offer) => {
    const pending = pendingRequests.get(offer.transferId);
    if (!pending) return;
    if (pending.peerId !== offer.peerId) return;

    try {
      const result = await transfer.receiveFile(offer.peerId, offer);
      window.dispatchEvent(
        new CustomEvent("peer-file-transfer-complete", {
          detail: {
            fileId: pending.fileId || offer.fileId,
            peerId: offer.peerId,
            blob: result.blob,
          },
        })
      );
    } catch (error) {
      window.dispatchEvent(
        new CustomEvent("peer-file-transfer-failed", {
          detail: {
            fileId: pending.fileId || offer.fileId,
            peerId: offer.peerId,
            error: error?.message || "Peer transfer failed",
          },
        })
      );
    } finally {
      pendingRequests.delete(offer.transferId);
    }
  };

  const onFileError = (event) => {
    const transferId = event?.transferId;
    if (!transferId) return;
    const pending = pendingRequests.get(transferId);
    if (!pending) return;

    pendingRequests.delete(transferId);
    window.dispatchEvent(
      new CustomEvent("peer-file-transfer-failed", {
        detail: {
          fileId: pending.fileId,
          peerId: pending.peerId,
          error: event?.error || "Peer reported transfer error",
        },
      })
    );
  };

  const onTransferRequest = async (event) => {
    const {
      fileId,
      peerId: remotePeerId,
      fileName,
      requestPath = null,
      mimeType = null,
    } = event?.detail || {};
    if (!fileId || !remotePeerId) return;

    try {
      await manager.initiateConnection(remotePeerId);
      await waitForPeerConnection(manager, remotePeerId);

      const transferId = `request-${fileId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      pendingRequests.set(transferId, { peerId: remotePeerId, fileId });
      manager.sendToPeer(remotePeerId, {
        type: "file-request",
        transferId,
        fileId,
        fileName: fileName || `file-${fileId}`,
        requestPath,
        mimeType,
      });
    } catch (error) {
      window.dispatchEvent(
        new CustomEvent("peer-file-transfer-failed", {
          detail: {
            fileId,
            peerId: remotePeerId,
            error: error?.message || "Unable to request file from peer",
          },
        })
      );
    }
  };

  manager.on("peer-data", onPeerData);
  transfer.on("file-offer", onFileOffer);
  transfer.on("file-error", onFileError);
  window.addEventListener("peer-file-transfer", onTransferRequest);

  manager.startSignaling(peerId).catch((error) => {
    console.warn("Failed to start peer signaling bridge:", error?.message || error);
  });

  return {
    peerId,
    stop: () => {
      window.removeEventListener("peer-file-transfer", onTransferRequest);
      manager.removeListener("peer-data", onPeerData);
      transfer.removeAllListeners?.("file-offer");
      transfer.removeAllListeners?.("file-error");
      pendingRequests.clear();
      manager.closeAllConnections();
    },
  };
}

export function startPeerTransferBridge(peerId) {
  if (!peerId) throw new Error("peerId is required");
  if (activeBridge?.peerId === peerId) return activeBridge;
  if (activeBridge) {
    activeBridge.stop();
    activeBridge = null;
  }
  activeBridge = createTransferBridge(peerId);
  return activeBridge;
}

export function stopPeerTransferBridge() {
  if (!activeBridge) return;
  activeBridge.stop();
  activeBridge = null;
}
