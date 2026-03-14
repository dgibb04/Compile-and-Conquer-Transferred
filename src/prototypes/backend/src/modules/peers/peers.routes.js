import express from 'express';
import {
  registerPeerController,
  updateHeartbeatController,
  markOfflineController,
  addPeerFileController,
  removePeerFileController,
  getPeersWithFileController,
  getOnlinePeersController,
  getUserPeersController,
  getPeerFilesController,
  replacePeerInventoryController,
  searchPeerInventoryController,
  validatePeerShareAccessController,
} from './peers.controller.js';
import { requireAuth } from '../../middleware/rolePermissions.js';

const router = express.Router();

/**
 * POST /api/peers/register
 * Register a new peer
 * Requires: authentication
 */
router.post('/register', requireAuth, registerPeerController);

/**
 * POST /api/peers/:peerId/heartbeat
 * Update peer heartbeat (keep-alive)
 */
router.post('/:peerId/heartbeat', updateHeartbeatController);

/**
 * POST /api/peers/:peerId/offline
 * Mark peer as offline
 */
router.post('/:peerId/offline', markOfflineController);

/**
 * POST /api/peers/:peerId/files/:fileId
 * Add file to peer
 */
router.post('/:peerId/files/:fileId', addPeerFileController);

/**
 * DELETE /api/peers/:peerId/files/:fileId
 * Remove file from peer
 */
router.delete('/:peerId/files/:fileId', removePeerFileController);

/**
 * GET /api/peers
 * Get all online peers
 */
router.get('/', getOnlinePeersController);

/**
 * GET /api/peers/my-peers
 * Get current user's peers
 * Requires: authentication
 */
router.get('/my-peers', requireAuth, getUserPeersController);

/**
 * GET /api/peers/inventory/search
 * Search peer-announced file inventory
 * Requires: authentication
 */
router.get('/inventory/search', requireAuth, searchPeerInventoryController);

/**
 * POST /api/peers/access-check
 * Validate whether a requester peer can access a share right now
 * Requires: authentication
 */
router.post('/access-check', requireAuth, validatePeerShareAccessController);

/**
 * POST /api/peers/:peerId/inventory
 * Replace peer-announced file inventory
 * Requires: authentication
 */
router.post('/:peerId/inventory', requireAuth, replacePeerInventoryController);

/**
 * GET /api/peers/:peerId/files
 * Get files from a peer
 */
router.get('/:peerId/files', getPeerFilesController);

export default router;
