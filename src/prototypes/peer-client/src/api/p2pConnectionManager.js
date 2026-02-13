/**
 * P2P WebRTC Communication System
 * Enables direct peer-to-peer communication for file transfers
 * Server acts as signaling server, not middleman for data transfer
 */

import SimplePeer from 'simple-peer/simplepeer.min.js';
import { API_BASE_URL } from './config';

class PeerEventEmitter {
  constructor() {
    this.events = {};
  }

  on(event, callback) {
    if (!this.events[event]) this.events[event] = [];
    this.events[event].push(callback);
  }

  emit(event, data) {
    if (this.events[event]) {
      this.events[event].forEach((callback) => callback(data));
    }
  }

  removeListener(event, callback) {
    if (this.events[event]) {
      this.events[event] = this.events[event].filter((cb) => cb !== callback);
    }
  }

  removeAllListeners(event) {
    if (event) {
      delete this.events[event];
      return;
    }
    this.events = {};
  }
}

function bytesToBase64(uint8) {
  let binary = "";
  const bytes = uint8 instanceof Uint8Array ? uint8 : new Uint8Array(uint8);
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64) {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function sha256HexFromBlob(blob) {
  const buffer = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  const view = new Uint8Array(digest);
  return Array.from(view).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * P2P Connection Manager
 * Handles WebRTC connections between peers
 */
export class P2PConnectionManager extends PeerEventEmitter {
  constructor(config = {}) {
    super();
    this.peers = new Map(); // peerId -> SimplePeer instance
    this.connections = new Map(); // connectionId -> connection metadata
    this.signalingServer =
      config.signalingServer ||
      `${String(API_BASE_URL || '').replace(/\/+$/, '')}/api/signaling`;
    this.localPeerId = config.localPeerId || null;
    this.signalingPollTimer = null;
    this.lastSignalingActivityAt = Date.now();
    this.lastIdlePollAt = 0;
    this.config = {
      iceServers: config.iceServers || [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
      ],
      ...config,
    };
  }

  /**
   * Initiate P2P connection to another peer
   */
  async initiateConnection(peerId) {
    this.lastSignalingActivityAt = Date.now();
    if (this.peers.has(peerId)) {
      const existing = this.peers.get(peerId);
      const state = existing?._pc?.connectionState || 'unknown';
      if (state === 'connected' || state === 'connecting' || state === 'new') {
        console.log(`Connection already exists to peer ${peerId}`);
        return existing;
      }

      // Existing peer object can be stale/failed. Recreate cleanly.
      try {
        existing?.destroy?.();
      } catch {
        // ignore cleanup errors
      }
      this.peers.delete(peerId);
    }

    console.log(`Initiating P2P connection to ${peerId}...`);

    // Create new peer (initiator = true)
    const peer = new SimplePeer({
      initiator: true,
      trickle: true,
      config: {
        iceServers: this.config.iceServers,
      },
    });

    // Store connection
    this.peers.set(peerId, peer);
    const connectionId = this.generateConnectionId();
    this.connections.set(connectionId, {
      peerId,
      initiator: true,
      created: Date.now(),
      state: 'connecting',
    });

    // Handle ICE candidates (send to signaling server)
    peer.on('signal', async (data) => {
      console.log(`Signaling data for ${peerId}:`, data.type);
      await this.sendSignalingMessage({ type: 'signal', toPeerId: peerId, data });
    });

    // Connection established
    peer.on('connect', () => {
      console.log(`Direct P2P connection established to ${peerId}`);
      const conn = this.connections.get(connectionId);
      if (conn) conn.state = 'connected';
      this.emit('peer-connected', { peerId, peer });
    });

    // Connection error
    peer.on('error', (error) => {
      console.error(`P2P error with ${peerId}:`, error);
      const conn = this.connections.get(connectionId);
      if (conn) conn.state = 'error';
      this.emit('peer-error', { peerId, error });
      this.closeConnection(peerId);
    });

    // Connection closed
    peer.on('close', () => {
      console.log(`P2P connection closed to ${peerId}`);
      const conn = this.connections.get(connectionId);
      if (conn) conn.state = 'closed';
      this.peers.delete(peerId);
      this.emit('peer-disconnected', { peerId });
    });

    // Receive data
    peer.on('data', (data) => {
      this.emit('peer-data', { peerId, data });
    });

    return peer;
  }

  /**
   * Accept incoming P2P connection
   */
  async acceptConnection(peerId, signalingData) {
    this.lastSignalingActivityAt = Date.now();
    console.log(`Accepting P2P connection from ${peerId}...`);

    if (this.peers.has(peerId)) {
      const existing = this.peers.get(peerId);
      existing.signal(signalingData);
      return existing;
    }

    // Create new peer (initiator = false)
    const peer = new SimplePeer({
      initiator: false,
      trickle: true,
      config: {
        iceServers: this.config.iceServers,
      },
    });

    // Store connection
    this.peers.set(peerId, peer);
    const connectionId = this.generateConnectionId();
    this.connections.set(connectionId, {
      peerId,
      initiator: false,
      created: Date.now(),
      state: 'connecting',
    });

    // Handle signal from initiator
    peer.signal(signalingData);

    // Handle ICE candidates
    peer.on('signal', async (data) => {
      console.log(`Signaling response to ${peerId}:`, data.type);
      await this.sendSignalingMessage({ type: 'signal', toPeerId: peerId, data });
    });

    // Connection established
    peer.on('connect', () => {
      console.log(`Direct P2P connection accepted from ${peerId}`);
      const conn = this.connections.get(connectionId);
      if (conn) conn.state = 'connected';
      this.emit('peer-connected', { peerId, peer });
    });

    // Error handling
    peer.on('error', (error) => {
      console.error(`P2P error with ${peerId}:`, error);
      const conn = this.connections.get(connectionId);
      if (conn) conn.state = 'error';
      this.emit('peer-error', { peerId, error });
      this.closeConnection(peerId);
    });

    // Close handling
    peer.on('close', () => {
      console.log(`P2P connection closed from ${peerId}`);
      const conn = this.connections.get(connectionId);
      if (conn) conn.state = 'closed';
      this.peers.delete(peerId);
      this.emit('peer-disconnected', { peerId });
    });

    // Receive data
    peer.on('data', (data) => {
      this.emit('peer-data', { peerId, data });
    });

    return peer;
  }

  /**
   * Send data directly to peer
   */
  sendToPeer(peerId, data) {
    const peer = this.peers.get(peerId);
    if (!peer) {
      throw new Error(`No connection to peer ${peerId}`);
    }

    if (peer._pc.connectionState !== 'connected') {
      throw new Error(`Connection to ${peerId} is not active`);
    }

    peer.send(JSON.stringify(data));
  }

  /**
   * Send signaling message through server
   */
  async sendSignalingMessage({ type = 'signal', toPeerId, data }) {
    try {
      this.lastSignalingActivityAt = Date.now();
      if (!this.localPeerId) {
        throw new Error("localPeerId is not set");
      }
      if (!toPeerId) {
        throw new Error("toPeerId is required");
      }

      const response = await fetch(this.signalingServer, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          from: this.localPeerId,
          to: toPeerId,
          data,
        }),
      });

      if (!response.ok) {
        throw new Error(`Signaling failed: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Signaling message error:', error);
      throw error;
    }
  }

  setLocalPeerId(peerId) {
    this.localPeerId = peerId;
  }

  startSignaling(peerId) {
    this.setLocalPeerId(peerId);
    if (this.signalingPollTimer) {
      window.clearInterval(this.signalingPollTimer);
      this.signalingPollTimer = null;
    }
    this.signalingPollTimer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      const now = Date.now();
      const hasActivePeer = Array.from(this.peers.values()).some((peer) => {
        const state = peer?._pc?.connectionState;
        return state === 'connected' || state === 'connecting' || state === 'new';
      });
      const isIdle = !hasActivePeer && now - this.lastSignalingActivityAt > 30000;
      if (isIdle) {
        if (now - this.lastIdlePollAt < 30000) {
          return;
        }
        this.lastIdlePollAt = now;
      }
      this.pollSignalingMessages().catch((error) => {
        console.warn('Signaling poll error:', error?.message || error);
      });
    }, 5000);
    return this.pollSignalingMessages();
  }

  stopSignaling() {
    if (this.signalingPollTimer) {
      window.clearInterval(this.signalingPollTimer);
      this.signalingPollTimer = null;
    }
  }

  async pollSignalingMessages() {
    if (!this.localPeerId) return;
    const response = await fetch(
      `${this.signalingServer}/messages/${encodeURIComponent(this.localPeerId)}`,
      { credentials: 'include' }
    );
    if (!response.ok) {
      throw new Error(`Signaling poll failed: ${response.status}`);
    }

    const payload = await response.json();
    const messages = payload?.messages || [];
    if (messages.length > 0) {
      this.lastSignalingActivityAt = Date.now();
    }
    for (const message of messages) {
      const fromPeerId = message?.from;
      const signalData = message?.data;
      const messageType = message?.type;
      if (!fromPeerId || !signalData) continue;
      if (!['signal', 'ice-candidate'].includes(messageType)) continue;

      const existing = this.peers.get(fromPeerId);
      if (existing) {
        existing.signal(signalData);
      } else {
        await this.acceptConnection(fromPeerId, signalData);
      }
    }
  }

  /**
   * Close connection to peer
   */
  closeConnection(peerId) {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.destroy();
      this.peers.delete(peerId);
    }
  }

  /**
   * Close all connections
   */
  closeAllConnections() {
    for (const [peerId, peer] of this.peers) {
      peer.destroy();
    }
    this.peers.clear();
    this.connections.clear();
    this.stopSignaling();
  }

  /**
   * Generate unique connection ID
   */
  generateConnectionId() {
    return `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get connection status
   */
  getConnectionStatus(peerId) {
    const peer = this.peers.get(peerId);
    if (!peer) return null;

    return {
      peerId,
      connected: peer._pc.connectionState === 'connected',
      state: peer._pc.connectionState,
      stats: {
        bytesSent: peer._pc.getStats ? 'available' : 'unavailable',
        bytesReceived: peer._pc.getStats ? 'available' : 'unavailable',
      },
    };
  }
}

/**
 * P2P File Transfer Protocol
 * Handles chunked file transfer over WebRTC
 */
export class P2PFileTransfer extends PeerEventEmitter {
  constructor(connectionManager) {
    super();
    this.manager = connectionManager;
    this.transfers = new Map(); // transferId -> transfer state
    this.chunkSize = 16384; // 16KB chunks

    // Listen for incoming transfers
    this.manager.on('peer-data', (event) => {
      this.handleIncomingMessage(event.peerId, event.data);
    });
  }

  /**
   * Send file to peer
   */
  async sendFile(peerId, file, options = {}) {
    return new Promise((resolve, reject) => {
      const bootstrap = async () => {
      const transferId = options.transferId || this.generateTransferId();
      const totalChunks = Math.ceil(file.size / this.chunkSize);
      const computedHash = file.hash || await sha256HexFromBlob(file);

      const transfer = {
        transferId,
        peerId,
        fileId: file.id || `file_${Date.now()}`,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSize: file.size,
        fileHash: computedHash,
        totalChunks,
        sentChunks: 0,
        startTime: Date.now(),
        state: 'sending',
      };

      this.transfers.set(transferId, transfer);

      // Send file metadata first
      try {
        this.manager.sendToPeer(peerId, {
          type: 'file-start',
          transferId,
          fileId: transfer.fileId,
          fileName: transfer.fileName,
          mimeType: transfer.mimeType,
          fileSize: transfer.fileSize,
          fileHash: transfer.fileHash,
          totalChunks: totalChunks,
        });
      } catch (error) {
        reject(error);
        return;
      }

      // Send chunks
      let chunkIndex = 0;
      const sendNextChunk = async () => {
        if (chunkIndex >= totalChunks) {
          transfer.state = 'completed';
          const duration = (Date.now() - transfer.startTime) / 1000;
          const speed = (file.size / (1024 * 1024)) / duration; // MB/s
          console.log(
            `File transfer completed: ${file.name} (${speed.toFixed(2)} MB/s)`
          );
          resolve({
            transferId,
            fileName: transfer.fileName,
            fileSize: transfer.fileSize,
            duration,
            speed,
          });
          return;
        }

        const start = chunkIndex * this.chunkSize;
        const end = Math.min(start + this.chunkSize, file.size);
        const chunkBlob = file.slice(start, end);
        const chunkBuffer = await chunkBlob.arrayBuffer();
        const payload = bytesToBase64(new Uint8Array(chunkBuffer));

        try {
          this.manager.sendToPeer(peerId, {
            type: 'file-chunk',
            transferId,
            chunkIndex,
            data: payload,
          });

          transfer.sentChunks++;
          chunkIndex++;

          // Throttle sending
          setTimeout(() => {
            sendNextChunk().catch((err) => {
              transfer.state = 'error';
              reject(err);
            });
          }, 10);
        } catch (error) {
          transfer.state = 'error';
          reject(error);
        }
      };

      sendNextChunk().catch((error) => {
        transfer.state = 'error';
        reject(error);
      });
      };

      bootstrap().catch((error) => {
        reject(error);
      });
    });
  }

  /**
   * Receive file from peer
   */
  async receiveFile(peerId, fileMetadata) {
    return new Promise((resolve, reject) => {
      const transferId = fileMetadata.transferId;
      const chunks = [];

      const transfer = {
        transferId,
        peerId,
        fileId: fileMetadata.fileId,
        fileName: fileMetadata.fileName,
        fileSize: fileMetadata.fileSize,
        fileHash: fileMetadata.fileHash,
        totalChunks: fileMetadata.totalChunks,
        receivedChunks: 0,
        startTime: Date.now(),
        state: 'receiving',
      };

      this.transfers.set(transferId, transfer);

      // Listen for file chunks
      const chunkHandler = (event) => {
        if (!event || event.peerId !== peerId) return;
        const data = this.decodeMessage(event.data);
        if (data.type === 'file-chunk' && data.transferId === transferId) {
          chunks[data.chunkIndex] = base64ToBytes(data.data);
          transfer.receivedChunks++;

          if (transfer.receivedChunks === transfer.totalChunks) {
            transfer.state = 'completed';
            const duration = (Date.now() - transfer.startTime) / 1000;
            const speed = (transfer.fileSize / (1024 * 1024)) / duration;

            // Combine chunks into blob
            const blob = new Blob(chunks, {
              type: fileMetadata.mimeType || 'application/octet-stream',
            });

            Promise.resolve()
              .then(async () => {
                let verified = true;
                if (transfer.fileHash) {
                  const digest = await sha256HexFromBlob(blob);
                  verified = digest === transfer.fileHash;
                }
                if (!verified) {
                  throw new Error(`File hash verification failed for ${fileMetadata.fileName}`);
                }

                console.log(
                  `File received: ${fileMetadata.fileName} (${speed.toFixed(2)} MB/s)`
                );

                this.manager.removeListener('peer-data', chunkHandler);
                resolve({
                  transferId,
                  blob,
                  fileName: fileMetadata.fileName,
                  fileSize: transfer.fileSize,
                  duration,
                  speed,
                  verified,
                });
              })
              .catch((err) => {
                transfer.state = 'error';
                this.manager.removeListener('peer-data', chunkHandler);
                reject(err);
              });
          }
        }
      };

      // Temporary listener for chunks
      this.manager.on('peer-data', chunkHandler);

      // Set timeout
      setTimeout(() => {
        if (transfer.state !== 'completed') {
          transfer.state = 'timeout';
          this.manager.removeListener('peer-data', chunkHandler);
          reject(new Error(`File transfer timeout for ${fileMetadata.fileName}`));
        }
      }, 300000); // 5 minute timeout
    });
  }

  /**
   * Handle incoming peer messages
   */
  handleIncomingMessage(peerId, data) {
    const message = this.decodeMessage(data);

    switch (message.type) {
      case 'file-start':
        this.emit('file-offer', {
          peerId,
          transferId: message.transferId,
          fileId: message.fileId,
          fileName: message.fileName,
          mimeType: message.mimeType || 'application/octet-stream',
          fileSize: message.fileSize,
          fileHash: message.fileHash,
          totalChunks: message.totalChunks,
        });
        break;

      case 'file-chunk':
        this.emit('file-chunk-received', {
          peerId,
          transferId: message.transferId,
          chunkIndex: message.chunkIndex,
          data: message.data,
        });
        break;

      case 'file-error':
        this.emit('file-error', {
          peerId,
          transferId: message.transferId,
          error: message.error,
        });
        break;
    }
  }

  decodeMessage(data) {
    if (typeof data === 'string') {
      return JSON.parse(data);
    }
    if (data instanceof Uint8Array) {
      return JSON.parse(new TextDecoder().decode(data));
    }
    return data;
  }

  /**
   * Cancel transfer
   */
  cancelTransfer(transferId) {
    const transfer = this.transfers.get(transferId);
    if (transfer) {
      transfer.state = 'cancelled';
      this.transfers.delete(transferId);
      return true;
    }
    return false;
  }

  /**
   * Generate transfer ID
   */
  generateTransferId() {
    return `xfer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
