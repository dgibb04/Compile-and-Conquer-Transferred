/**
 * WebRTC Signaling Server Routes
 * Server acts as middleman only for connection setup (ICE candidates, SDP)
 * Actual file transfer is P2P (encrypted WebRTC data channel)
 */

import express from 'express';
import { requireAuth } from '../../middleware/rolePermissions.js';
import redisClient from '../../config/redis.js';

const router = express.Router();

/**
 * Redis store for signaling messages
 * Key format: "sig:{peerId}"
 * Value: JSON array of messages
 * TTL: 5 minutes (300 seconds) — managed by Redis
 * Max messages per peer: 100 (trimmed with lTrim)
 */

/**
 * POST /api/signaling
 * Send signaling message (ICE candidates, SDP offers/answers)
 * This is NOT for file data, only connection setup
 */
router.post('/', requireAuth, async (req, res) => {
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

    // Store message in Redis list
    const message = JSON.stringify({
      type,
      from: from || `user_${userId}`,
      data,
      timestamp: Date.now(),
    });

    await redisClient.rPush(`sig:${to}`, message);
    await redisClient.expire(`sig:${to}`, 300); // 5-minute TTL

    // Keep queue size limited (max 100 messages per peer)
    await redisClient.lTrim(`sig:${to}`, -100, -1);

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
router.get('/messages/:peerId', requireAuth, async (req, res) => {
  try {
    const { peerId } = req.params;

    // Retrieve all messages from Redis list
    const messageStrings = await redisClient.lRange(`sig:${peerId}`, 0, -1);
    const messages = messageStrings.map((str) => JSON.parse(str));

    // Clear messages after retrieval
    await redisClient.del(`sig:${peerId}`);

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
router.post('/ice-candidate', requireAuth, async (req, res) => {
  try {
    const { toPeerId, candidate } = req.body;
    const userId = req.session.user.id;

    if (!toPeerId || !candidate) {
      return res.status(400).json({
        error: 'Missing toPeerId or candidate',
      });
    }

    // Queue ICE candidate in Redis
    const message = JSON.stringify({
      type: 'ice-candidate',
      from: `user_${userId}`,
      data: candidate,
      timestamp: Date.now(),
    });

    await redisClient.rPush(`sig:${toPeerId}`, message);
    await redisClient.expire(`sig:${toPeerId}`, 300);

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
router.post('/offer', requireAuth, async (req, res) => {
  try {
    const { toPeerId, offer } = req.body;
    const userId = req.session.user.id;

    if (!toPeerId || !offer) {
      return res.status(400).json({
        error: 'Missing toPeerId or offer',
      });
    }

    const message = JSON.stringify({
      type: 'signal',
      subtype: 'offer',
      from: `user_${userId}`,
      data: offer,
      timestamp: Date.now(),
    });

    await redisClient.rPush(`sig:${toPeerId}`, message);
    await redisClient.expire(`sig:${toPeerId}`, 300);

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
router.post('/answer', requireAuth, async (req, res) => {
  try {
    const { toPeerId, answer } = req.body;
    const userId = req.session.user.id;

    if (!toPeerId || !answer) {
      return res.status(400).json({
        error: 'Missing toPeerId or answer',
      });
    }

    const message = JSON.stringify({
      type: 'signal',
      subtype: 'answer',
      from: `user_${userId}`,
      data: answer,
      timestamp: Date.now(),
    });

    await redisClient.rPush(`sig:${toPeerId}`, message);
    await redisClient.expire(`sig:${toPeerId}`, 300);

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
router.post('/keep-alive', requireAuth, async (req, res) => {
  try {
    const { peerId } = req.body;
    const userId = req.session.user.id;

    // Queue keep-alive in Redis
    const message = JSON.stringify({
      type: 'keep-alive',
      from: `user_${userId}`,
      timestamp: Date.now(),
    });

    await redisClient.rPush(`sig:${peerId}`, message);
    await redisClient.expire(`sig:${peerId}`, 300);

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

// Redis handles automatic cleanup via TTL on signaling keys
// No manual cleanup interval needed

export default router;
