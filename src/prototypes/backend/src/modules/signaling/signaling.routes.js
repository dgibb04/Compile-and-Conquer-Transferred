/**
 * WebRTC Signaling Server Routes
 * Server acts as middleman only for connection setup (ICE candidates, SDP)
 * Actual file transfer is P2P (encrypted WebRTC data channel)
 */

import express from 'express';
import { requireAuth } from '../../middleware/rolePermissions.js';

const router = express.Router();

// In-memory store for signaling messages
// In production, use Redis for multi-instance deployment
const signalingMessages = new Map(); // peerId -> messages queue

/**
 * POST /api/signaling
 * Send signaling message (ICE candidates, SDP offers/answers)
 * This is NOT for file data, only connection setup
 */
router.post('/', requireAuth, (req, res) => {
  try {
    const { type, from, to, data } = req.body;
    const userId = req.session.user.id;

    // Validate
    if (!type || !to || !data) {
      return res.status(400).json({
        error: 'Missing required fields: type, to, data',
      });
    }

    if (!['signal', 'ice-candidate', 'keep-alive'].includes(type)) {
      return res.status(400).json({
        error: 'Invalid signaling message type',
      });
    }

    // Store message for target peer
    if (!signalingMessages.has(to)) {
      signalingMessages.set(to, []);
    }

    signalingMessages.get(to).push({
      type,
      from: from || `user_${userId}`,
      data,
      timestamp: Date.now(),
    });

    // Keep queue size limited (max 100 messages per peer)
    const queue = signalingMessages.get(to);
    if (queue.length > 100) {
      queue.shift();
    }

    return res.json({
      success: true,
      message: 'Signaling message queued',
    });
  } catch (error) {
    console.error('Signaling error:', error);
    return res.status(500).json({
      error: 'Signaling failed',
    });
  }
});

/**
 * GET /api/signaling/messages/:peerId
 * Retrieve queued signaling messages for peer
 * Peer should poll this endpoint periodically
 */
router.get('/messages/:peerId', requireAuth, (req, res) => {
  try {
    const { peerId } = req.params;
    const messages = signalingMessages.get(peerId) || [];

    // Clear messages after retrieval
    signalingMessages.delete(peerId);

    return res.json({
      peerId,
      messages,
      count: messages.length,
    });
  } catch (error) {
    console.error('Get messages error:', error);
    return res.status(500).json({
      error: 'Failed to retrieve messages',
    });
  }
});

/**
 * POST /api/signaling/ice-candidate
 * Send ICE candidate for NAT traversal
 */
router.post('/ice-candidate', requireAuth, (req, res) => {
  try {
    const { toPeerId, candidate } = req.body;
    const userId = req.session.user.id;

    if (!toPeerId || !candidate) {
      return res.status(400).json({
        error: 'Missing toPeerId or candidate',
      });
    }

    // Queue ICE candidate
    if (!signalingMessages.has(toPeerId)) {
      signalingMessages.set(toPeerId, []);
    }

    signalingMessages.get(toPeerId).push({
      type: 'ice-candidate',
      from: `user_${userId}`,
      data: candidate,
      timestamp: Date.now(),
    });

    return res.json({ success: true });
  } catch (error) {
    console.error('ICE candidate error:', error);
    return res.status(500).json({
      error: 'Failed to send ICE candidate',
    });
  }
});

/**
 * POST /api/signaling/offer
 * Send SDP offer to establish connection
 */
router.post('/offer', requireAuth, (req, res) => {
  try {
    const { toPeerId, offer } = req.body;
    const userId = req.session.user.id;

    if (!toPeerId || !offer) {
      return res.status(400).json({
        error: 'Missing toPeerId or offer',
      });
    }

    if (!signalingMessages.has(toPeerId)) {
      signalingMessages.set(toPeerId, []);
    }

    signalingMessages.get(toPeerId).push({
      type: 'signal',
      subtype: 'offer',
      from: `user_${userId}`,
      data: offer,
      timestamp: Date.now(),
    });

    return res.json({ success: true, queued: true });
  } catch (error) {
    console.error('Offer error:', error);
    return res.status(500).json({
      error: 'Failed to send offer',
    });
  }
});

/**
 * POST /api/signaling/answer
 * Send SDP answer to complete connection
 */
router.post('/answer', requireAuth, (req, res) => {
  try {
    const { toPeerId, answer } = req.body;
    const userId = req.session.user.id;

    if (!toPeerId || !answer) {
      return res.status(400).json({
        error: 'Missing toPeerId or answer',
      });
    }

    if (!signalingMessages.has(toPeerId)) {
      signalingMessages.set(toPeerId, []);
    }

    signalingMessages.get(toPeerId).push({
      type: 'signal',
      subtype: 'answer',
      from: `user_${userId}`,
      data: answer,
      timestamp: Date.now(),
    });

    return res.json({ success: true, queued: true });
  } catch (error) {
    console.error('Answer error:', error);
    return res.status(500).json({
      error: 'Failed to send answer',
    });
  }
});

/**
 * POST /api/signaling/keep-alive
 * Keep connection alive and report status
 */
router.post('/keep-alive', requireAuth, (req, res) => {
  try {
    const { peerId } = req.body;
    const userId = req.session.user.id;

    // Queue keep-alive
    if (!signalingMessages.has(peerId)) {
      signalingMessages.set(peerId, []);
    }

    signalingMessages.get(peerId).push({
      type: 'keep-alive',
      from: `user_${userId}`,
      timestamp: Date.now(),
    });

    return res.json({
      success: true,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Keep-alive error:', error);
    return res.status(500).json({
      error: 'Keep-alive failed',
    });
  }
});

/**
 * Cleanup old messages periodically
 * Run every 5 minutes to remove stale signaling data
 */
setInterval(() => {
  const now = Date.now();
  const maxAge = 5 * 60 * 1000; // 5 minutes

  for (const [peerId, messages] of signalingMessages) {
    const filtered = messages.filter((msg) => now - msg.timestamp < maxAge);

    if (filtered.length === 0) {
      signalingMessages.delete(peerId);
    } else if (filtered.length < messages.length) {
      signalingMessages.set(peerId, filtered);
    }
  }
}, 5 * 60 * 1000);

export default router;
