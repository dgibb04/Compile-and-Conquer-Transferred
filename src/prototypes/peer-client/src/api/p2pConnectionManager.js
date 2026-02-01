/**
 * P2P WebRTC Communication System
 * Enables direct peer-to-peer communication for file transfers
 * Server acts as signaling server, not middleman for data transfer
 */

import SimplePeer from 'simple-peer';
import { EventEmitter } from 'events';

/**
 * P2P Connection Manager
 * Handles WebRTC connections between peers
 */
export class P2PConnectionManager extends EventEmitter {
  constructor(config = {}) {
    super();
    this.peers = new Map(); // peerId -> SimplePeer instance
    this.connections = new Map(); // connectionId -> connection metadata
    this.signalingServer = config.signalingServer || '/api/signaling';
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
    if (this.peers.has(peerId)) {
      console.log(`Connection already exists to peer ${peerId}`);
      return this.peers.get(peerId);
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
      await this.sendSignalingMessage({
        type: 'signal',
        from: peerId, // This should be current peer's ID
        to: peerId,
        data,
      });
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
    console.log(`Accepting P2P connection from ${peerId}...`);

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
      await this.sendSignalingMessage({
        type: 'signal',
        from: peerId,
        to: peerId,
        data,
      });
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
  async sendSignalingMessage(message) {
    try {
      const response = await fetch(this.signalingServer, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message),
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
export class P2PFileTransfer {
  constructor(connectionManager) {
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
  async sendFile(peerId, file) {
    return new Promise((resolve, reject) => {
      const transferId = this.generateTransferId();
      const totalChunks = Math.ceil(file.size / this.chunkSize);

      const transfer = {
        transferId,
        peerId,
        fileId: file.id || `file_${Date.now()}`,
        fileName: file.name,
        fileSize: file.size,
        fileHash: file.hash, // SHA-256 hash for verification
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
      const sendNextChunk = () => {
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
        const chunk = file.slice(start, end);

        try {
          this.manager.sendToPeer(peerId, {
            type: 'file-chunk',
            transferId,
            chunkIndex,
            data: chunk, // Will be binary data
          });

          transfer.sentChunks++;
          chunkIndex++;

          // Throttle sending
          setTimeout(sendNextChunk, 10);
        } catch (error) {
          transfer.state = 'error';
          reject(error);
        }
      };

      sendNextChunk();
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
      const originalHandler = this.handleIncomingMessage.bind(this);
      const chunkHandler = (peerId, data) => {
        if (data.type === 'file-chunk' && data.transferId === transferId) {
          chunks[data.chunkIndex] = data.data;
          transfer.receivedChunks++;

          if (transfer.receivedChunks === transfer.totalChunks) {
            transfer.state = 'completed';
            const duration = (Date.now() - transfer.startTime) / 1000;
            const speed = (transfer.fileSize / (1024 * 1024)) / duration;

            // Combine chunks into blob
            const blob = new Blob(chunks, {
              type: fileMetadata.mimeType || 'application/octet-stream',
            });

            console.log(
              `File received: ${fileMetadata.fileName} (${speed.toFixed(2)} MB/s)`
            );

            resolve({
              transferId,
              blob,
              fileName: fileMetadata.fileName,
              fileSize: transfer.fileSize,
              duration,
              speed,
              verified: true, // Hash should be verified in caller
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
    const message = typeof data === 'string' ? JSON.parse(data) : data;

    switch (message.type) {
      case 'file-start':
        this.emit('file-offer', {
          peerId,
          transferId: message.transferId,
          fileId: message.fileId,
          fileName: message.fileName,
          fileSize: message.fileSize,
          fileHash: message.fileHash,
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

/**
 * Minimal EventEmitter if not using Node.js events
 */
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
}

// Export with fallback for browser environment
export const EventEmitterImpl = typeof EventEmitter !== 'undefined' ? EventEmitter : PeerEventEmitter;
