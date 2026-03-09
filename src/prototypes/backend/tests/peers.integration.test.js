/**
 * Integration Tests for Peers Controller
 * Tests the full request-response cycle with real Express middleware.
 * Uses service-layer mocking to avoid DB pool singleton issues
 * (e.g. inventoryTablesEnsured persisting across tests).
 *
 * Endpoints covered:
 *   POST   /api/peers/register
 *   POST   /api/peers/:peerId/heartbeat
 *   POST   /api/peers/:peerId/offline
 *   POST   /api/peers/:peerId/files/:fileId
 *   DELETE /api/peers/:peerId/files/:fileId
 *   GET    /api/peers
 *   GET    /api/peers/my-peers
 *   GET    /api/peers/inventory/search
 *   POST   /api/peers/access-check
 *   POST   /api/peers/:peerId/inventory
 *   GET    /api/peers/:peerId/files
 */

import { jest } from '@jest/globals';

// ---------------------------------------------------------------------------
// Mock the service layer BEFORE any dynamic imports
// ---------------------------------------------------------------------------
const mockService = {
  registerPeer: jest.fn(),
  updatePeerHeartbeat: jest.fn(),
  markPeerOffline: jest.fn(),
  addPeerFile: jest.fn(),
  removePeerFile: jest.fn(),
  getPeersWithFile: jest.fn(),
  getOnlinePeers: jest.fn(),
  getUserPeers: jest.fn(),
  getPeerFiles: jest.fn(),
  getPeerAvailabilityForFiles: jest.fn(),
  replacePeerInventory: jest.fn(),
  searchPeerInventory: jest.fn(),
  validatePeerShareAccess: jest.fn(),
};

jest.unstable_mockModule('../src/modules/peers/peers.service.js', () => mockService);

// ---------------------------------------------------------------------------
// Dynamic imports (must come after unstable_mockModule calls)
// ---------------------------------------------------------------------------
const { mockSessionStore } = await import('./setup.js');
const request = (await import('supertest')).default;
const express = (await import('express')).default;
const session = (await import('express-session')).default;
const cookieParser = (await import('cookie-parser')).default;
const { default: peersRouter } = await import('../src/modules/peers/peers.routes.js');

// ---------------------------------------------------------------------------
// Test app factory
// ---------------------------------------------------------------------------
function createTestApp() {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());
  app.use(
    session({
      secret: 'test-secret',
      resave: false,
      saveUninitialized: true,
      store: mockSessionStore,
    })
  );

  // Inject authenticated user for requests carrying the test-session cookie
  app.use((req, _res, next) => {
    if (req.cookies?.['connect.sid'] === 'test-session' && !req.session.user) {
      req.session.user = { id: 1, email: 'test@example.com', role: 'student' };
    }
    next();
  });

  app.use('/api/peers', peersRouter);

  return app;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const AUTH_COOKIE = 'connect.sid=test-session';

const mockPeerRow = (overrides = {}) => ({
  id: 'uuid-peer-1',
  user_id: 1,
  peer_id: 'peer-abc-123',
  online_status: true,
  last_seen: new Date().toISOString(),
  created_at: new Date().toISOString(),
  ...overrides,
});

const mockFileRow = (overrides = {}) => ({
  id: 1,
  peer_id: 'uuid-peer-1',
  file_id: 10,
  last_updated: new Date().toISOString(),
  ...overrides,
});

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('Peers Controller Integration Tests', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();
    app = createTestApp();
  });

  // ==========================================================================
  // POST /api/peers/register
  // ==========================================================================

  describe('POST /api/peers/register - Register Peer', () => {
    describe('Happy Path', () => {
      test('should register a peer for an authenticated user', async () => {
        mockService.registerPeer.mockResolvedValue('uuid-peer-1');

        const response = await request(app)
          .post('/api/peers/register')
          .set('Cookie', AUTH_COOKIE)
          .send({ peerId: 'peer-abc-123' })
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.internalId).toBe('uuid-peer-1');
        expect(mockService.registerPeer).toHaveBeenCalledWith(1, 'peer-abc-123');
      });
    });

    describe('Authentication', () => {
      test('should return 401 when no session cookie provided', async () => {
        const response = await request(app)
          .post('/api/peers/register')
          .send({ peerId: 'peer-abc-123' })
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Validation', () => {
      test('should return 400 when peerId is missing', async () => {
        const response = await request(app)
          .post('/api/peers/register')
          .set('Cookie', AUTH_COOKIE)
          .send({})
          .expect(400);

        expect(response.body.error).toMatch(/peerId/i);
      });

      test('should return 400 when peerId is empty string', async () => {
        const response = await request(app)
          .post('/api/peers/register')
          .set('Cookie', AUTH_COOKIE)
          .send({ peerId: '' })
          .expect(400);

        expect(response.body.error).toMatch(/peerId/i);
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on service error', async () => {
        mockService.registerPeer.mockRejectedValue(new Error('DB connection lost'));

        const response = await request(app)
          .post('/api/peers/register')
          .set('Cookie', AUTH_COOKIE)
          .send({ peerId: 'peer-abc-123' })
          .expect(500);

        expect(response.body.error).toBe('Failed to register peer');
      });
    });
  });

  // ==========================================================================
  // POST /api/peers/:peerId/heartbeat
  // ==========================================================================

  describe('POST /api/peers/:peerId/heartbeat - Update Heartbeat', () => {
    describe('Happy Path', () => {
      test('should update heartbeat for a known peer', async () => {
        mockService.updatePeerHeartbeat.mockResolvedValue(true);

        const response = await request(app)
          .post('/api/peers/peer-abc-123/heartbeat')
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(mockService.updatePeerHeartbeat).toHaveBeenCalledWith('peer-abc-123');
      });
    });

    describe('Not Found', () => {
      test('should return 404 when peer does not exist', async () => {
        mockService.updatePeerHeartbeat.mockResolvedValue(false);

        const response = await request(app)
          .post('/api/peers/nonexistent-peer/heartbeat')
          .expect(404);

        expect(response.body.error).toBe('Peer not found');
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on service error', async () => {
        mockService.updatePeerHeartbeat.mockRejectedValue(new Error('Query failed'));

        const response = await request(app)
          .post('/api/peers/peer-abc-123/heartbeat')
          .expect(500);

        expect(response.body.error).toBe('Failed to update heartbeat');
      });
    });
  });

  // ==========================================================================
  // POST /api/peers/:peerId/offline
  // ==========================================================================

  describe('POST /api/peers/:peerId/offline - Mark Peer Offline', () => {
    describe('Happy Path', () => {
      test('should mark a peer as offline', async () => {
        mockService.markPeerOffline.mockResolvedValue(true);

        const response = await request(app)
          .post('/api/peers/peer-abc-123/offline')
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(mockService.markPeerOffline).toHaveBeenCalledWith('peer-abc-123');
      });
    });

    describe('Not Found', () => {
      test('should return 404 when peer does not exist', async () => {
        mockService.markPeerOffline.mockResolvedValue(false);

        const response = await request(app)
          .post('/api/peers/ghost-peer/offline')
          .expect(404);

        expect(response.body.error).toBe('Peer not found');
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on service error', async () => {
        mockService.markPeerOffline.mockRejectedValue(new Error('DB error'));

        const response = await request(app)
          .post('/api/peers/peer-abc-123/offline')
          .expect(500);

        expect(response.body.error).toBe('Failed to mark peer offline');
      });
    });
  });

  // ==========================================================================
  // POST /api/peers/:peerId/files/:fileId
  // ==========================================================================

  describe('POST /api/peers/:peerId/files/:fileId - Add File to Peer', () => {
    describe('Happy Path', () => {
      test('should add a file record for a peer', async () => {
        mockService.addPeerFile.mockResolvedValue(undefined);

        const response = await request(app)
          .post('/api/peers/peer-abc-123/files/10')
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(mockService.addPeerFile).toHaveBeenCalledWith('peer-abc-123', '10');
      });
    });

    describe('Not Found', () => {
      test('should return 404 when peer does not exist', async () => {
        mockService.addPeerFile.mockRejectedValue(new Error('Peer not found'));

        const response = await request(app)
          .post('/api/peers/ghost-peer/files/10')
          .expect(404);

        expect(response.body.error).toBe('Peer not found');
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on service error', async () => {
        mockService.addPeerFile.mockRejectedValue(new Error('DB error'));

        const response = await request(app)
          .post('/api/peers/peer-abc-123/files/10')
          .expect(500);

        expect(response.body.error).toBe('Failed to add file to peer');
      });
    });
  });

  // ==========================================================================
  // DELETE /api/peers/:peerId/files/:fileId
  // ==========================================================================

  describe('DELETE /api/peers/:peerId/files/:fileId - Remove File from Peer', () => {
    describe('Happy Path', () => {
      test('should remove a file from a peer', async () => {
        mockService.removePeerFile.mockResolvedValue(undefined);

        const response = await request(app)
          .delete('/api/peers/peer-abc-123/files/10')
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(mockService.removePeerFile).toHaveBeenCalledWith('peer-abc-123', '10');
      });
    });

    describe('Not Found', () => {
      test('should return 404 when peer does not exist', async () => {
        mockService.removePeerFile.mockRejectedValue(new Error('Peer not found'));

        const response = await request(app)
          .delete('/api/peers/ghost-peer/files/10')
          .expect(404);

        expect(response.body.error).toBe('Peer not found');
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on service error', async () => {
        mockService.removePeerFile.mockRejectedValue(new Error('DB error'));

        const response = await request(app)
          .delete('/api/peers/peer-abc-123/files/10')
          .expect(500);

        expect(response.body.error).toBe('Failed to remove file from peer');
      });
    });
  });

  // ==========================================================================
  // GET /api/peers
  // ==========================================================================

  describe('GET /api/peers - Get Online Peers', () => {
    describe('Happy Path', () => {
      test('should return all online peers', async () => {
        const peers = [mockPeerRow(), mockPeerRow({ peer_id: 'peer-xyz-456' })];
        mockService.getOnlinePeers.mockResolvedValue(peers);

        const response = await request(app)
          .get('/api/peers')
          .expect(200);

        expect(response.body.peers).toHaveLength(2);
        expect(response.body.count).toBe(2);
      });

      test('should return empty array when no peers are online', async () => {
        mockService.getOnlinePeers.mockResolvedValue([]);

        const response = await request(app)
          .get('/api/peers')
          .expect(200);

        expect(response.body.peers).toEqual([]);
        expect(response.body.count).toBe(0);
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on service error', async () => {
        mockService.getOnlinePeers.mockRejectedValue(new Error('DB error'));

        const response = await request(app)
          .get('/api/peers')
          .expect(500);

        expect(response.body.error).toBe('Failed to fetch online peers');
      });
    });
  });

  // ==========================================================================
  // GET /api/peers/my-peers
  // ==========================================================================

  describe('GET /api/peers/my-peers - Get User Peers', () => {
    describe('Happy Path', () => {
      test('should return peers belonging to authenticated user', async () => {
        mockService.getUserPeers.mockResolvedValue([mockPeerRow()]);

        const response = await request(app)
          .get('/api/peers/my-peers')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body.peers).toHaveLength(1);
        expect(response.body.count).toBe(1);
        expect(mockService.getUserPeers).toHaveBeenCalledWith(1);
      });

      test('should return empty array when user has no peers', async () => {
        mockService.getUserPeers.mockResolvedValue([]);

        const response = await request(app)
          .get('/api/peers/my-peers')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body.peers).toEqual([]);
        expect(response.body.count).toBe(0);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .get('/api/peers/my-peers')
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on service error', async () => {
        mockService.getUserPeers.mockRejectedValue(new Error('DB error'));

        const response = await request(app)
          .get('/api/peers/my-peers')
          .set('Cookie', AUTH_COOKIE)
          .expect(500);

        expect(response.body.error).toBe('Failed to fetch user peers');
      });
    });
  });

  // ==========================================================================
  // GET /api/peers/:peerId/files
  // ==========================================================================

  describe('GET /api/peers/:peerId/files - Get Files for a Peer', () => {
    describe('Happy Path', () => {
      test('should return files for a given peer', async () => {
        const files = [mockFileRow(), mockFileRow({ file_id: 11 })];
        mockService.getPeerFiles.mockResolvedValue(files);

        const response = await request(app)
          .get('/api/peers/peer-abc-123/files')
          .expect(200);

        expect(response.body.files).toHaveLength(2);
        expect(response.body.count).toBe(2);
        expect(mockService.getPeerFiles).toHaveBeenCalledWith('peer-abc-123');
      });

      test('should return empty array when peer has no files', async () => {
        mockService.getPeerFiles.mockResolvedValue([]);

        const response = await request(app)
          .get('/api/peers/peer-abc-123/files')
          .expect(200);

        expect(response.body.files).toEqual([]);
        expect(response.body.count).toBe(0);
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on service error', async () => {
        mockService.getPeerFiles.mockRejectedValue(new Error('DB error'));

        const response = await request(app)
          .get('/api/peers/peer-abc-123/files')
          .expect(500);

        expect(response.body.error).toBe('Failed to fetch peer files');
      });
    });
  });

  // ==========================================================================
  // POST /api/peers/:peerId/inventory
  // ==========================================================================

  describe('POST /api/peers/:peerId/inventory - Replace Peer Inventory', () => {
    describe('Happy Path', () => {
      test('should replace inventory for authenticated peer owner', async () => {
        mockService.replacePeerInventory.mockResolvedValue(undefined);

        const items = [
          { shareId: 'share-1', filename: 'notes.pdf', visibility: 'public', groupIds: [] },
          { shareId: 'share-2', filename: 'lab.docx', visibility: 'group', groupIds: ['group-1'] },
        ];

        const response = await request(app)
          .post('/api/peers/peer-abc-123/inventory')
          .set('Cookie', AUTH_COOKIE)
          .send({ items })
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.count).toBe(2);
        expect(mockService.replacePeerInventory).toHaveBeenCalledWith('peer-abc-123', 1, items);
      });

      test('should accept empty items array and clear inventory', async () => {
        mockService.replacePeerInventory.mockResolvedValue(undefined);

        const response = await request(app)
          .post('/api/peers/peer-abc-123/inventory')
          .set('Cookie', AUTH_COOKIE)
          .send({ items: [] })
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.count).toBe(0);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .post('/api/peers/peer-abc-123/inventory')
          .send({ items: [] })
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Authorization', () => {
      test('should return 403 when user does not own the peer', async () => {
        mockService.replacePeerInventory.mockRejectedValue(
          new Error('Unauthorized peer inventory update')
        );

        const response = await request(app)
          .post('/api/peers/peer-abc-123/inventory')
          .set('Cookie', AUTH_COOKIE)
          .send({ items: [] })
          .expect(403);

        expect(response.body.error).toMatch(/insufficient permissions/i);
      });

      test('should return 404 when peer does not exist', async () => {
        mockService.replacePeerInventory.mockRejectedValue(new Error('Peer not found'));

        const response = await request(app)
          .post('/api/peers/ghost-peer/inventory')
          .set('Cookie', AUTH_COOKIE)
          .send({ items: [] })
          .expect(404);

        expect(response.body.error).toBe('Peer not found');
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on service error', async () => {
        mockService.replacePeerInventory.mockRejectedValue(new Error('DB error'));

        const response = await request(app)
          .post('/api/peers/peer-abc-123/inventory')
          .set('Cookie', AUTH_COOKIE)
          .send({ items: [] })
          .expect(500);

        expect(response.body.error).toBe('Failed to update peer inventory');
      });
    });
  });

  // ==========================================================================
  // GET /api/peers/inventory/search
  // ==========================================================================

  describe('GET /api/peers/inventory/search - Search Peer Inventory', () => {
    describe('Happy Path', () => {
      test('should return matching files from peer inventory', async () => {
        const mockInventoryItem = {
          share_id: 'share-1',
          filename: 'notes.pdf',
          peer_id: 'peer-abc-123',
          visibility: 'public',
        };
        mockService.searchPeerInventory.mockResolvedValue([mockInventoryItem]);

        const response = await request(app)
          .get('/api/peers/inventory/search?q=notes')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body.files).toHaveLength(1);
        expect(response.body.count).toBe(1);
      });

      test('should return empty array when no matches found', async () => {
        mockService.searchPeerInventory.mockResolvedValue([]);

        const response = await request(app)
          .get('/api/peers/inventory/search?q=nonexistent')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body.files).toEqual([]);
        expect(response.body.count).toBe(0);
      });

      test('should support group_id filter', async () => {
        mockService.searchPeerInventory.mockResolvedValue([]);

        const response = await request(app)
          .get('/api/peers/inventory/search?group_id=group-uuid-1')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body).toHaveProperty('files');
        expect(mockService.searchPeerInventory).toHaveBeenCalledWith(
          1,
          expect.objectContaining({ groupId: 'group-uuid-1' })
        );
      });

      test('should support pagination via limit and offset', async () => {
        mockService.searchPeerInventory.mockResolvedValue([]);

        const response = await request(app)
          .get('/api/peers/inventory/search?limit=10&offset=20')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body).toHaveProperty('files');
        expect(mockService.searchPeerInventory).toHaveBeenCalledWith(
          1,
          expect.objectContaining({ limit: 10, offset: 20 })
        );
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .get('/api/peers/inventory/search')
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on service error', async () => {
        mockService.searchPeerInventory.mockRejectedValue(new Error('DB error'));

        const response = await request(app)
          .get('/api/peers/inventory/search')
          .set('Cookie', AUTH_COOKIE)
          .expect(500);

        expect(response.body.error).toBe('Failed to search peer inventory');
      });
    });
  });

  // ==========================================================================
  // POST /api/peers/access-check
  // ==========================================================================

  describe('POST /api/peers/access-check - Validate Peer Share Access', () => {
    describe('Happy Path', () => {
      test('should allow access for a public share', async () => {
        mockService.validatePeerShareAccess.mockResolvedValue({ allowed: true });

        const response = await request(app)
          .post('/api/peers/access-check')
          .set('Cookie', AUTH_COOKIE)
          .send({
            requesterPeerId: 'requester-peer',
            ownerPeerId: 'peer-abc-123',
            shareId: 'share-1',
            visibility: 'public',
            groupIds: [],
          })
          .expect(200);

        expect(response.body.allowed).toBe(true);
      });

      test('should allow access for a group-scoped share when user is a member', async () => {
        mockService.validatePeerShareAccess.mockResolvedValue({ allowed: true, reason: 'group_member' });

        const response = await request(app)
          .post('/api/peers/access-check')
          .set('Cookie', AUTH_COOKIE)
          .send({
            requesterPeerId: 'requester-peer',
            ownerPeerId: 'peer-abc-123',
            shareId: 'share-1',
            visibility: 'group',
            groupIds: ['group-1'],
          })
          .expect(200);

        expect(response.body).toHaveProperty('allowed');
      });

      test('should deny access for a group-scoped share when user is not a member', async () => {
        mockService.validatePeerShareAccess.mockResolvedValue({ allowed: false, reason: 'not_in_group' });

        const response = await request(app)
          .post('/api/peers/access-check')
          .set('Cookie', AUTH_COOKIE)
          .send({
            requesterPeerId: 'requester-peer',
            ownerPeerId: 'peer-abc-123',
            shareId: 'share-1',
            visibility: 'group',
            groupIds: ['group-99'],
          })
          .expect(200);

        expect(response.body.allowed).toBe(false);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .post('/api/peers/access-check')
          .send({ requesterPeerId: 'requester-peer' })
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Validation', () => {
      test('should return 400 when requesterPeerId is missing', async () => {
        const response = await request(app)
          .post('/api/peers/access-check')
          .set('Cookie', AUTH_COOKIE)
          .send({ visibility: 'public' })
          .expect(400);

        expect(response.body.error).toMatch(/requesterPeerId/i);
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on service error', async () => {
        mockService.validatePeerShareAccess.mockRejectedValue(new Error('DB error'));

        const response = await request(app)
          .post('/api/peers/access-check')
          .set('Cookie', AUTH_COOKIE)
          .send({ requesterPeerId: 'requester-peer' })
          .expect(500);

        expect(response.body.error).toBe('Failed to validate peer access');
      });
    });
  });

  // ==========================================================================
  // HTTP Method Enforcement
  // ==========================================================================

  describe('HTTP Method Enforcement', () => {
    test('GET /api/peers/register should return 404 (wrong method)', async () => {
      await request(app)
        .get('/api/peers/register')
        .set('Cookie', AUTH_COOKIE)
        .expect(404);
    });

    test('GET /api/peers/access-check should return 404 (wrong method)', async () => {
      await request(app)
        .get('/api/peers/access-check')
        .set('Cookie', AUTH_COOKIE)
        .expect(404);
    });
  });

  // ==========================================================================
  // Multi-Endpoint: Peer Lifecycle
  // ==========================================================================

  describe('Peer Lifecycle', () => {
    test('should support full peer lifecycle: register → heartbeat → offline', async () => {
      mockService.registerPeer.mockResolvedValue('uuid-peer-lifecycle-1');
      const registerRes = await request(app)
        .post('/api/peers/register')
        .set('Cookie', AUTH_COOKIE)
        .send({ peerId: 'peer-lifecycle-1' })
        .expect(200);
      expect(registerRes.body.success).toBe(true);

      mockService.updatePeerHeartbeat.mockResolvedValue(true);
      const heartbeatRes = await request(app)
        .post('/api/peers/peer-lifecycle-1/heartbeat')
        .expect(200);
      expect(heartbeatRes.body.success).toBe(true);

      mockService.markPeerOffline.mockResolvedValue(true);
      const offlineRes = await request(app)
        .post('/api/peers/peer-lifecycle-1/offline')
        .expect(200);
      expect(offlineRes.body.success).toBe(true);
    });

    test('should support file inventory lifecycle: add file → list files → remove file', async () => {
      mockService.addPeerFile.mockResolvedValue(undefined);
      const addRes = await request(app)
        .post('/api/peers/peer-abc-123/files/42')
        .expect(200);
      expect(addRes.body.success).toBe(true);

      mockService.getPeerFiles.mockResolvedValue([mockFileRow({ file_id: 42 })]);
      const listRes = await request(app)
        .get('/api/peers/peer-abc-123/files')
        .expect(200);
      expect(listRes.body.count).toBe(1);

      mockService.removePeerFile.mockResolvedValue(undefined);
      const removeRes = await request(app)
        .delete('/api/peers/peer-abc-123/files/42')
        .expect(200);
      expect(removeRes.body.success).toBe(true);
    });
  });
});
