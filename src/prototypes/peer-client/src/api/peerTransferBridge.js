import { API_BASE_URL } from "./config";
import { P2PConnectionManager, P2PFileTransfer } from "./p2pConnectionManager";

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
