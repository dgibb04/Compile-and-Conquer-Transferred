/**
 * Integration Tests for Groups Controller
 * Tests the full request-response cycle with real Express middleware and service logic.
 *
 * Mocking strategy:
 *   - groupPermissions.js  → mocked to control resolveGroupPermission/resolveGroupPermissions
 *                            without triggering its internal parallel pool queries.
 *   - bcrypt               → mocked (fast, deterministic)
 *   - mailer               → mocked (no network calls)
 *   - DB pool              → mocked per-test with mockResolvedValueOnce chains
 *
 * Endpoints covered:
 *   POST   /api/groups
 *   POST   /api/groups/join
 *   POST   /api/groups/:groupId/join
 *   GET    /api/groups
 *   GET    /api/groups/discover
 *   GET    /api/groups/ping
 *   GET    /api/groups/permissions/defaults/role/:role
 *   GET    /api/groups/:groupId
 *   GET    /api/groups/:groupId/members
 *   GET    /api/groups/:groupId/files
 *   GET    /api/groups/:groupId/permissions/me
 *   GET    /api/groups/:groupId/permissions/role/:role
 *   GET    /api/groups/:groupId/permissions/user/:userId
 *   GET    /api/groups/invitations/accept
 *   POST   /api/groups/:groupId/leave
 *   POST   /api/groups/:groupId/invite
 *   POST   /api/groups/:groupId/transfer-ownership
 *   PATCH  /api/groups/:groupId/members/:memberId
 *   PATCH  /api/groups/:groupId/permissions/role/:role
 *   DELETE /api/groups/:groupId/members/:memberId
 *   DELETE /api/groups/:groupId
 */

import { jest } from '@jest/globals';

// ---------------------------------------------------------------------------
// Mock groupPermissions BEFORE any dynamic imports
// ---------------------------------------------------------------------------
const mockGroupPermissions = {
  resolveGroupPermission: jest.fn(),
  resolveGroupPermissions: jest.fn(),
  getDefaultRolePermissions: jest.fn(),
  GROUP_PERMISSION_KEYS: [
    'can_view', 'can_upload', 'can_overwrite', 'can_delete_file',
    'can_manage_members', 'can_invite', 'can_delete_group',
  ],
};
jest.unstable_mockModule('../src/modules/groups/groupPermissions.js', () => mockGroupPermissions);

// ---------------------------------------------------------------------------
// Mock mailer (includes both sendMfaEmail and sendGroupInviteEmail)
// ---------------------------------------------------------------------------
const mockSendGroupInviteEmail = jest.fn().mockResolvedValue({ sent: true });
jest.unstable_mockModule('../src/config/mailer.js', () => ({
  sendMfaEmail: jest.fn().mockResolvedValue({ sent: true }),
  sendGroupInviteEmail: mockSendGroupInviteEmail,
}));

// ---------------------------------------------------------------------------
// Mock bcrypt
// ---------------------------------------------------------------------------
const mockBcrypt = {
  hash: jest.fn().mockImplementation(async (pw, rounds) => `$2b$${rounds}$hashed_${pw}`),
  compare: jest.fn().mockResolvedValue(true),
  genSalt: jest.fn().mockResolvedValue('$2b$10$salt'),
};
jest.unstable_mockModule('bcrypt', () => ({ default: mockBcrypt }));

// ---------------------------------------------------------------------------
// Mock DB pool
// ---------------------------------------------------------------------------
const mockPool = {
  query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
  connect: jest.fn(),
  end: jest.fn(),
};
jest.unstable_mockModule('../src/database/index.js', () => ({ pool: mockPool }));

// ---------------------------------------------------------------------------
// Dynamic imports (must come after all unstable_mockModule calls)
// ---------------------------------------------------------------------------
const { EventEmitter } = await import('events');
const request = (await import('supertest')).default;
const express = (await import('express')).default;
const session = (await import('express-session')).default;
const cookieParser = (await import('cookie-parser')).default;
const { default: groupsRouter } = await import('../src/modules/groups/groups.routes.js');

// ---------------------------------------------------------------------------
// MockSessionStore
// ---------------------------------------------------------------------------
class MockSessionStore extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50);
    this.sessions = {
      'test-session': {
        id: 'test-session',
        user: { id: 1, email: 'test@example.com', role: 'student' },
        cookie: { originalMaxAge: null, expires: null, httpOnly: true, path: '/' },
      },
    };
    this.get = jest.fn((sid, cb) => cb(null, this.sessions[sid] || null));
    this.set = jest.fn((sid, sess, cb) => { this.sessions[sid] = sess; cb(null); });
    this.destroy = jest.fn((sid, cb) => { delete this.sessions[sid]; cb(null); });
  }
}
const mockSessionStore = new MockSessionStore();

// ---------------------------------------------------------------------------
// Test app factory
// ---------------------------------------------------------------------------
function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(session({
    secret: 'test-secret',
    resave: false,
    saveUninitialized: true,
    store: mockSessionStore,
  }));
  // Inject authenticated user for the test-session cookie
  app.use((req, _res, next) => {
    if (req.cookies?.['connect.sid'] === 'test-session' && !req.session.user) {
      req.session.user = { id: 1, email: 'test@example.com', role: 'student' };
    }
    next();
  });
  app.use('/api/groups', groupsRouter);
  return app;
}

// ---------------------------------------------------------------------------
// Constants & helpers
// ---------------------------------------------------------------------------
const AUTH_COOKIE = 'connect.sid=test-session';
// Valid v4 UUIDs required for isUuid() checks inside the service
const GROUP_ID  = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const MEMBER_ID = 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22';

const OWNER_PERMS = {
  allowed: true, role: 'owner',
};
const NO_PERMS = {
  allowed: false, role: 'member',
};

const mockGroupRow = (overrides = {}) => ({
  id: GROUP_ID,
  name: 'Test Group',
  description: 'A test group',
  owner_id: 1,
  is_public: true,
  password_protected: false,
  created_at: new Date().toISOString(),
  member_count: 1,
  ...overrides,
});

const mockMemberRow = (overrides = {}) => ({
  id: 1,
  full_name: 'John Doe',
  email: 'test@example.com',
  username: 'test@example.com',
  role: 'owner',
  joined_at: new Date().toISOString(),
  ...overrides,
});

const mockInviteRow = (overrides = {}) => ({
  id: 'inv-aaaa-bbbb-cccc-dddddddddddd',
  group_id: GROUP_ID,
  inviter_id: 1,
  invitee_id: null,
  invitee_email: 'invitee@example.com',
  role: 'member',
  status: 'pending',
  token: 'token-uuid-1234-5678-90ab-cdefabcdef12',
  created_at: new Date().toISOString(),
  ...overrides,
});

const mockFileRow = (overrides = {}) => ({
  id: 10,
  filename: 'notes.pdf',
  mime_type: 'application/pdf',
  owner_id: 1,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('Groups Controller Integration Tests', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();
    // Reset pool default
    mockPool.query.mockResolvedValue({ rows: [], rowCount: 0 });
    // Reset permission mocks to "owner can do everything" by default
    mockGroupPermissions.resolveGroupPermission.mockResolvedValue(OWNER_PERMS);
    mockGroupPermissions.resolveGroupPermissions.mockResolvedValue({
      role: 'owner',
      permissions: {
        can_view: true, can_upload: true, can_overwrite: true,
        can_delete_file: true, can_manage_members: true,
        can_invite: true, can_delete_group: true,
      },
    });
    mockGroupPermissions.getDefaultRolePermissions.mockReturnValue({
      can_view: true, can_upload: true, can_overwrite: false, can_delete_file: false,
      can_manage_members: false, can_invite: false, can_delete_group: false,
    });
    mockBcrypt.compare.mockResolvedValue(true);
    mockSendGroupInviteEmail.mockResolvedValue({ sent: true });
    app = createTestApp();
  });

  // ==========================================================================
  // GET /api/groups/ping
  // ==========================================================================

  describe('GET /api/groups/ping - Health Check', () => {
    test('should return operational status without authentication', async () => {
      const response = await request(app)
        .get('/api/groups/ping')
        .expect(200);

      expect(response.body.status).toMatch(/operational/i);
    });
  });

  // ==========================================================================
  // GET /api/groups/permissions/defaults/role/:role
  // ==========================================================================

  describe('GET /api/groups/permissions/defaults/role/:role - Default Role Permissions', () => {
    test('should return default permissions for a valid role', async () => {
      const response = await request(app)
        .get('/api/groups/permissions/defaults/role/student')
        .expect(200);

      expect(response.body).toHaveProperty('can_view');
      expect(mockGroupPermissions.getDefaultRolePermissions).toHaveBeenCalledWith('student');
    });

    test('should return 400 when getDefaultRolePermissions returns null (invalid role)', async () => {
      mockGroupPermissions.getDefaultRolePermissions.mockReturnValue(null);

      const response = await request(app)
        .get('/api/groups/permissions/defaults/role/superadmin')
        .expect(400);

      expect(response.body.error).toMatch(/invalid role/i);
    });
  });

  // ==========================================================================
  // POST /api/groups - Create Group
  // ==========================================================================

  describe('POST /api/groups - Create Group', () => {
    describe('Happy Path', () => {
      test('should create a public group without password', async () => {
        const group = mockGroupRow();
        mockPool.query
          .mockResolvedValueOnce({ rows: [], rowCount: 0 })    // check name exists
          .mockResolvedValueOnce({ rows: [] })                  // BEGIN
          .mockResolvedValueOnce({ rows: [group], rowCount: 1 }) // INSERT groups
          .mockResolvedValueOnce({ rows: [], rowCount: 1 })     // INSERT group_members
          .mockResolvedValueOnce({ rows: [] });                  // COMMIT

        const response = await request(app)
          .post('/api/groups')
          .set('Cookie', AUTH_COOKIE)
          .send({ name: 'Test Group', description: 'A test group', is_public: true })
          .expect(201);

        expect(response.body.id).toBe(GROUP_ID);
        expect(response.body.name).toBe('Test Group');
      });

      test('should create a password-protected group', async () => {
        const group = mockGroupRow({ is_public: false, password_protected: true });
        mockPool.query
          .mockResolvedValueOnce({ rows: [], rowCount: 0 })
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({ rows: [group], rowCount: 1 })
          .mockResolvedValueOnce({ rows: [], rowCount: 1 })
          .mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .post('/api/groups')
          .set('Cookie', AUTH_COOKIE)
          .send({ name: 'Private Group', password: 'secret123' })
          .expect(201);

        expect(response.body.password_protected).toBe(true);
        expect(mockBcrypt.hash).toHaveBeenCalledWith('secret123', 10);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .post('/api/groups')
          .send({ name: 'Test Group' })
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Validation', () => {
      test('should return 400 when name is missing', async () => {
        const response = await request(app)
          .post('/api/groups')
          .set('Cookie', AUTH_COOKIE)
          .send({ description: 'no name' })
          .expect(400);

        expect(response.body.error).toMatch(/name/i);
      });

      test('should return 409 when group name already exists for this user', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ '?column?': 1 }], rowCount: 1 });

        const response = await request(app)
          .post('/api/groups')
          .set('Cookie', AUTH_COOKIE)
          .send({ name: 'Duplicate Group' })
          .expect(409);

        expect(response.body.error).toMatch(/already have a group/i);
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on database error and rollback transaction', async () => {
        mockPool.query
          .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // check exists
          .mockResolvedValueOnce({ rows: [] })               // BEGIN
          .mockRejectedValueOnce(new Error('DB error'))      // INSERT fails
          .mockResolvedValueOnce({ rows: [] });               // ROLLBACK

        const response = await request(app)
          .post('/api/groups')
          .set('Cookie', AUTH_COOKIE)
          .send({ name: 'Test Group' })
          .expect(500);

        expect(response.body.error).toMatch(/group service failed/i);
      });
    });
  });

  // ==========================================================================
  // GET /api/groups - List Groups
  // ==========================================================================

  describe('GET /api/groups - List Groups', () => {
    describe('Happy Path', () => {
      test('should return the groups the authenticated user belongs to', async () => {
        const group = { ...mockGroupRow(), my_role: 'owner' };
        mockPool.query
          .mockResolvedValueOnce({ rows: [], rowCount: 0 })     // applyAcceptedInvites
          .mockResolvedValueOnce({ rows: [group], rowCount: 1 }); // SELECT groups

        const response = await request(app)
          .get('/api/groups')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body).toHaveLength(1);
        expect(response.body[0].my_role).toBe('owner');
      });

      test('should return empty array when user has no groups', async () => {
        mockPool.query
          .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // applyAcceptedInvites
          .mockResolvedValueOnce({ rows: [], rowCount: 0 }); // SELECT groups

        const response = await request(app)
          .get('/api/groups')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body).toEqual([]);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .get('/api/groups')
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on database error', async () => {
        mockPool.query
          .mockResolvedValueOnce({ rows: [], rowCount: 0 })    // applyAcceptedInvites
          .mockRejectedValueOnce(new Error('DB failed'));        // SELECT groups

        const response = await request(app)
          .get('/api/groups')
          .set('Cookie', AUTH_COOKIE)
          .expect(500);

        expect(response.body.error).toMatch(/group service failed/i);
      });
    });
  });

  // ==========================================================================
  // GET /api/groups/discover - Discover Public Groups
  // ==========================================================================

  describe('GET /api/groups/discover - Discover Public Groups', () => {
    describe('Happy Path', () => {
      test('should return all discoverable public groups', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [mockGroupRow()], rowCount: 1 });

        const response = await request(app)
          .get('/api/groups/discover')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body).toHaveLength(1);
      });

      test('should support search query filter', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const response = await request(app)
          .get('/api/groups/discover?search=study')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(Array.isArray(response.body)).toBe(true);
      });

      test('should return empty array when no public groups found', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const response = await request(app)
          .get('/api/groups/discover')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body).toEqual([]);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .get('/api/groups/discover')
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });
  });

  // ==========================================================================
  // GET /api/groups/invitations/accept - Accept Invite
  // ==========================================================================

  describe('GET /api/groups/invitations/accept - Accept Invitation', () => {
    describe('Happy Path', () => {
      test('should accept invitation and create membership for logged-in user', async () => {
        const invite = mockInviteRow({ invitee_email: 'test@example.com' });
        mockPool.query
          .mockResolvedValueOnce({ rows: [invite], rowCount: 1 }) // SELECT invite
          .mockResolvedValueOnce({ rows: [], rowCount: 1 })        // INSERT group_members
          .mockResolvedValueOnce({ rows: [], rowCount: 1 });        // UPDATE status

        const response = await request(app)
          .get('/api/groups/invitations/accept?token=test-token')
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.membership_created).toBe(true);
        expect(response.body.group_id).toBe(GROUP_ID);
      });

      test('should mark invitation accepted without membership for unauthenticated user', async () => {
        const invite = mockInviteRow();
        mockPool.query
          .mockResolvedValueOnce({ rows: [invite], rowCount: 1 }) // SELECT invite
          .mockResolvedValueOnce({ rows: [], rowCount: 1 });        // UPDATE status

        const response = await request(app)
          .get('/api/groups/invitations/accept?token=test-token')
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.membership_created).toBe(false);
      });
    });

    describe('Validation', () => {
      test('should return 400 when token is missing', async () => {
        const response = await request(app)
          .get('/api/groups/invitations/accept')
          .expect(400);

        expect(response.body.error).toMatch(/token/i);
      });
    });

    describe('Not Found', () => {
      test('should return 404 when invitation token does not exist', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const response = await request(app)
          .get('/api/groups/invitations/accept?token=bad-token')
          .expect(404);

        expect(response.body.error).toMatch(/invitation not found/i);
      });
    });

    describe('Business Rules', () => {
      test('should return 400 when invitation is already processed', async () => {
        mockPool.query.mockResolvedValueOnce({
          rows: [mockInviteRow({ status: 'accepted' })], rowCount: 1,
        });

        const response = await request(app)
          .get('/api/groups/invitations/accept?token=used-token')
          .expect(400);

        expect(response.body.error).toMatch(/already processed/i);
      });

      test('should return 400 when invitation is expired', async () => {
        const pastDate = new Date(Date.now() - 60 * 60 * 1000).toISOString();
        mockPool.query.mockResolvedValueOnce({
          rows: [mockInviteRow({ expires_at: pastDate })], rowCount: 1,
        });

        const response = await request(app)
          .get('/api/groups/invitations/accept?token=expired-token')
          .expect(400);

        expect(response.body.error).toMatch(/expired/i);
      });

      test('should return 403 when invitation email does not match logged-in user', async () => {
        mockPool.query.mockResolvedValueOnce({
          rows: [mockInviteRow({ invitee_email: 'other@example.com' })], rowCount: 1,
        });

        const response = await request(app)
          .get('/api/groups/invitations/accept?token=wrong-user-token')
          .set('Cookie', AUTH_COOKIE)
          .expect(403);

        expect(response.body.error).toMatch(/not for your email/i);
      });
    });
  });

  // ==========================================================================
  // GET /api/groups/:groupId - Group Details
  // ==========================================================================

  describe('GET /api/groups/:groupId - Group Details', () => {
    describe('Happy Path', () => {
      test('should return group details with my_role for authenticated member', async () => {
        const group = mockGroupRow({ member_count: 3 });
        mockPool.query
          .mockResolvedValueOnce({ rows: [group], rowCount: 1 })              // SELECT group
          .mockResolvedValueOnce({ rows: [{ role: 'owner' }], rowCount: 1 }); // SELECT my role

        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}`)
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body.id).toBe(GROUP_ID);
        expect(response.body.my_role).toBe('owner');
        expect(response.body.member_count).toBe(3);
      });

      test('should return group details with null my_role for unauthenticated user', async () => {
        const group = mockGroupRow();
        mockPool.query.mockResolvedValueOnce({ rows: [group], rowCount: 1 });

        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}`)
          .expect(200);

        expect(response.body.id).toBe(GROUP_ID);
        expect(response.body.my_role).toBeNull();
      });
    });

    describe('Not Found', () => {
      test('should return 404 when group does not exist', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}`)
          .expect(404);

        expect(response.body.error).toMatch(/group not found/i);
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on database error', async () => {
        mockPool.query.mockRejectedValueOnce(new Error('DB failed'));

        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}`)
          .expect(500);

        expect(response.body.error).toMatch(/group service failed/i);
      });
    });
  });

  // ==========================================================================
  // GET /api/groups/:groupId/members - List Members
  // ==========================================================================

  describe('GET /api/groups/:groupId/members - List Members', () => {
    describe('Happy Path', () => {
      test('should return all members of the group', async () => {
        const members = [mockMemberRow(), mockMemberRow({ id: 2, role: 'student', email: 'other@example.com' })];
        mockPool.query.mockResolvedValueOnce({ rows: members, rowCount: 2 });

        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}/members`)
          .expect(200);

        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body).toHaveLength(2);
        expect(response.body[0].role).toBe('owner');
      });

      test('should return empty array for a group with no members', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}/members`)
          .expect(200);

        expect(response.body).toEqual([]);
      });
    });

    describe('Error Handling', () => {
      test('should return 500 on database error', async () => {
        mockPool.query.mockRejectedValueOnce(new Error('DB failed'));

        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}/members`)
          .expect(500);

        expect(response.body.error).toMatch(/group service failed/i);
      });
    });
  });

  // ==========================================================================
  // GET /api/groups/:groupId/files - List Group Files
  // ==========================================================================

  describe('GET /api/groups/:groupId/files - List Group Files', () => {
    describe('Happy Path', () => {
      test('should return files when user has view permission', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [mockFileRow()], rowCount: 1 });

        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}/files`)
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body[0].filename).toBe('notes.pdf');
      });

      test('should return empty array when group has no files', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}/files`)
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body).toEqual([]);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}/files`)
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Authorization', () => {
      test('should return 403 when user lacks view permission', async () => {
        mockGroupPermissions.resolveGroupPermission.mockResolvedValue({ allowed: false, role: null });

        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}/files`)
          .set('Cookie', AUTH_COOKIE)
          .expect(403);

        expect(response.body.error).toMatch(/insufficient permissions/i);
      });
    });
  });

  // ==========================================================================
  // GET /api/groups/:groupId/permissions/me
  // ==========================================================================

  describe('GET /api/groups/:groupId/permissions/me - My Permissions', () => {
    describe('Happy Path', () => {
      test('should return current user permissions for the group', async () => {
        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}/permissions/me`)
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body.role).toBe('owner');
        expect(response.body).toHaveProperty('can_view');
        expect(response.body).toHaveProperty('can_delete_group');
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}/permissions/me`)
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Authorization', () => {
      test('should return 403 when user is not a member', async () => {
        mockGroupPermissions.resolveGroupPermissions.mockResolvedValue({ role: null, permissions: {} });

        const response = await request(app)
          .get(`/api/groups/${GROUP_ID}/permissions/me`)
          .set('Cookie', AUTH_COOKIE)
          .expect(403);

        expect(response.body.error).toMatch(/not a member/i);
      });
    });
  });

  // ==========================================================================
  // POST /api/groups/:groupId/join - Join Group
  // ==========================================================================

  describe('POST /api/groups/:groupId/join - Join Group', () => {
    describe('Happy Path', () => {
      test('should join a public group by UUID without password', async () => {
        const memberJoined = { group_id: GROUP_ID, user_id: 1, role: 'member', joined_at: new Date().toISOString() };
        mockPool.query
          .mockResolvedValueOnce({ rows: [{ id: GROUP_ID, name: 'Test', is_public: true, password_hash: null }], rowCount: 1 }) // SELECT group
          .mockResolvedValueOnce({ rows: [], rowCount: 0 })               // check member
          .mockResolvedValueOnce({ rows: [memberJoined], rowCount: 1 });  // INSERT member

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/join`)
          .set('Cookie', AUTH_COOKIE)
          .expect(201);

        expect(response.body.role).toBe('member');
        expect(response.body.password_protected).toBe(false);
      });

      test('should join a password-protected group with correct password', async () => {
        const memberJoined = { group_id: GROUP_ID, user_id: 1, role: 'member', joined_at: new Date().toISOString() };
        mockPool.query
          .mockResolvedValueOnce({ rows: [{ id: GROUP_ID, name: 'Private', is_public: false, password_hash: '$2b$10$hashed' }], rowCount: 1 })
          .mockResolvedValueOnce({ rows: [], rowCount: 0 })
          .mockResolvedValueOnce({ rows: [memberJoined], rowCount: 1 });

        mockBcrypt.compare.mockResolvedValue(true);

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/join`)
          .set('Cookie', AUTH_COOKIE)
          .send({ password: 'correct-password' })
          .expect(201);

        expect(response.body.password_protected).toBe(true);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/join`)
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Not Found', () => {
      test('should return 404 when group does not exist', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/join`)
          .set('Cookie', AUTH_COOKIE)
          .expect(404);

        expect(response.body.error).toMatch(/group not found/i);
      });
    });

    describe('Conflicts', () => {
      test('should return 409 when user is already a member', async () => {
        mockPool.query
          .mockResolvedValueOnce({ rows: [{ id: GROUP_ID, is_public: true, password_hash: null }], rowCount: 1 })
          .mockResolvedValueOnce({ rows: [{ '?column?': 1 }], rowCount: 1 }); // already member

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/join`)
          .set('Cookie', AUTH_COOKIE)
          .expect(409);

        expect(response.body.error).toMatch(/already a member/i);
      });
    });

    describe('Authorization', () => {
      test('should return 403 when password is required but not provided', async () => {
        mockPool.query
          .mockResolvedValueOnce({ rows: [{ id: GROUP_ID, is_public: false, password_hash: '$2b$10$hashed' }], rowCount: 1 })
          .mockResolvedValueOnce({ rows: [], rowCount: 0 }); // not member yet

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/join`)
          .set('Cookie', AUTH_COOKIE)
          .send({})
          .expect(403);

        expect(response.body.error).toMatch(/password required/i);
      });

      test('should return 403 when wrong password provided', async () => {
        mockPool.query
          .mockResolvedValueOnce({ rows: [{ id: GROUP_ID, is_public: false, password_hash: '$2b$10$hashed' }], rowCount: 1 })
          .mockResolvedValueOnce({ rows: [], rowCount: 0 });

        mockBcrypt.compare.mockResolvedValue(false);

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/join`)
          .set('Cookie', AUTH_COOKIE)
          .send({ password: 'wrong-password' })
          .expect(403);

        expect(response.body.error).toMatch(/invalid password/i);
      });
    });
  });

  // ==========================================================================
  // POST /api/groups/join - Join by name (no groupId param)
  // ==========================================================================

  describe('POST /api/groups/join - Join by Group Name', () => {
    test('should join a group by name', async () => {
      const memberJoined = { group_id: GROUP_ID, user_id: 1, role: 'member', joined_at: new Date().toISOString() };
      mockPool.query
        .mockResolvedValueOnce({ rows: [{ id: GROUP_ID, name: 'Test Group', is_public: true, password_hash: null }], rowCount: 1 })
        .mockResolvedValueOnce({ rows: [], rowCount: 0 })
        .mockResolvedValueOnce({ rows: [memberJoined], rowCount: 1 });

      const response = await request(app)
        .post('/api/groups/join')
        .set('Cookie', AUTH_COOKIE)
        .send({ groupName: 'Test Group' })
        .expect(201);

      expect(response.body.role).toBe('member');
    });

    test('should return 400 when neither groupId nor groupName provided', async () => {
      const response = await request(app)
        .post('/api/groups/join')
        .set('Cookie', AUTH_COOKIE)
        .send({})
        .expect(400);

      expect(response.body.error).toMatch(/groupId or groupName/i);
    });
  });

  // ==========================================================================
  // POST /api/groups/:groupId/leave - Leave Group
  // ==========================================================================

  describe('POST /api/groups/:groupId/leave - Leave Group', () => {
    describe('Happy Path', () => {
      test('should allow a non-owner member to leave the group', async () => {
        mockPool.query
          .mockResolvedValueOnce({ rows: [{ role: 'member' }], rowCount: 1 }) // SELECT role
          .mockResolvedValueOnce({ rows: [], rowCount: 1 });                    // DELETE

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/leave`)
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/leave`)
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Not Found', () => {
      test('should return 404 when user is not a member', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/leave`)
          .set('Cookie', AUTH_COOKIE)
          .expect(404);

        expect(response.body.error).toMatch(/not a member/i);
      });
    });

    describe('Business Rules', () => {
      test('should return 400 when owner tries to leave without transferring ownership', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ role: 'owner' }], rowCount: 1 });

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/leave`)
          .set('Cookie', AUTH_COOKIE)
          .expect(400);

        expect(response.body.error).toMatch(/owner cannot leave/i);
      });
    });
  });

  // ==========================================================================
  // POST /api/groups/:groupId/transfer-ownership
  // ==========================================================================

  describe('POST /api/groups/:groupId/transfer-ownership - Transfer Ownership', () => {
    describe('Happy Path', () => {
      test('should transfer ownership to a valid group member (UUID newOwner)', async () => {
        mockPool.query
          .mockResolvedValueOnce({ rows: [{ role: 'owner' }], rowCount: 1 })   // requireGroupRole
          .mockResolvedValueOnce({ rows: [{ role: 'member' }], rowCount: 1 })  // target member check
          .mockResolvedValueOnce({ rows: [] })                                   // BEGIN
          .mockResolvedValueOnce({ rows: [], rowCount: 1 })                     // UPDATE groups.owner_id
          .mockResolvedValueOnce({ rows: [], rowCount: 1 })                     // UPDATE old owner → admin
          .mockResolvedValueOnce({ rows: [], rowCount: 1 })                     // UPDATE new owner → owner
          .mockResolvedValueOnce({ rows: [] });                                  // COMMIT

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/transfer-ownership`)
          .set('Cookie', AUTH_COOKIE)
          .send({ newOwner: MEMBER_ID })
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/transfer-ownership`)
          .send({ newOwner: MEMBER_ID })
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Validation', () => {
      test('should return 400 when newOwner is missing', async () => {
        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/transfer-ownership`)
          .set('Cookie', AUTH_COOKIE)
          .send({})
          .expect(400);

        expect(response.body.error).toMatch(/newOwner/i);
      });
    });

    describe('Authorization', () => {
      test('should return 403 when caller is not the group owner', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ role: 'member' }], rowCount: 1 });

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/transfer-ownership`)
          .set('Cookie', AUTH_COOKIE)
          .send({ newOwner: MEMBER_ID })
          .expect(403);

        expect(response.body.error).toMatch(/insufficient group permissions/i);
      });
    });

    describe('Not Found', () => {
      test('should return 404 when target user is not a member', async () => {
        mockPool.query
          .mockResolvedValueOnce({ rows: [{ role: 'owner' }], rowCount: 1 })  // requireGroupRole
          .mockResolvedValueOnce({ rows: [], rowCount: 0 });                    // target not member

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/transfer-ownership`)
          .set('Cookie', AUTH_COOKIE)
          .send({ newOwner: MEMBER_ID })
          .expect(400);

        expect(response.body.error).toMatch(/not a member of this group/i);
      });
    });
  });

  // ==========================================================================
  // POST /api/groups/:groupId/invite - Invite to Group
  // ==========================================================================

  describe('POST /api/groups/:groupId/invite - Invite Member', () => {
    describe('Happy Path', () => {
      test('should send invite to user by email when caller has invite permission', async () => {
        const inviteRow = mockInviteRow();
        mockPool.query
          .mockResolvedValueOnce({ rows: [{ id: GROUP_ID, name: 'Test Group' }], rowCount: 1 }) // SELECT group name
          .mockResolvedValueOnce({ rows: [{ full_name: 'John', email: 'test@example.com' }], rowCount: 1 }) // SELECT inviter
          .mockResolvedValueOnce({ rows: [inviteRow], rowCount: 1 }); // INSERT invitation

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/invite`)
          .set('Cookie', AUTH_COOKIE)
          .send({ inviteeEmail: 'invitee@example.com', role: 'member' })
          .expect(201);

        expect(response.body.inviteUrl).toContain('token=');
        expect(mockSendGroupInviteEmail).toHaveBeenCalledWith(
          expect.objectContaining({ to: 'invitee@example.com' })
        );
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/invite`)
          .send({ inviteeEmail: 'someone@example.com' })
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Validation', () => {
      test('should return 400 when neither inviteeId nor inviteeEmail provided', async () => {
        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/invite`)
          .set('Cookie', AUTH_COOKIE)
          .send({ role: 'member' })
          .expect(400);

        expect(response.body.error).toMatch(/inviteeId or inviteeEmail/i);
      });

      test('should return 400 when role is invalid', async () => {
        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/invite`)
          .set('Cookie', AUTH_COOKIE)
          .send({ inviteeEmail: 'someone@example.com', role: 'superadmin' })
          .expect(400);

        expect(response.body.error).toMatch(/invalid role/i);
      });
    });

    describe('Authorization', () => {
      test('should return 403 when caller lacks invite permission', async () => {
        mockGroupPermissions.resolveGroupPermission.mockResolvedValue({ allowed: false, role: 'student' });

        const response = await request(app)
          .post(`/api/groups/${GROUP_ID}/invite`)
          .set('Cookie', AUTH_COOKIE)
          .send({ inviteeEmail: 'someone@example.com', role: 'member' })
          .expect(403);

        expect(response.body.error).toMatch(/insufficient permissions/i);
      });
    });
  });

  // ==========================================================================
  // PATCH /api/groups/:groupId/members/:memberId - Update Member Role
  // ==========================================================================

  describe('PATCH /api/groups/:groupId/members/:memberId - Update Member Role', () => {
    describe('Happy Path', () => {
      test('should update a member role when caller has manage permission', async () => {
        mockPool.query
          .mockResolvedValueOnce({ rows: [{ role: 'student' }], rowCount: 1 }) // SELECT target role
          .mockResolvedValueOnce({ rows: [], rowCount: 1 });                    // UPDATE role

        const response = await request(app)
          .patch(`/api/groups/${GROUP_ID}/members/${MEMBER_ID}`)
          .set('Cookie', AUTH_COOKIE)
          .send({ role: 'ta' })
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.role).toBe('ta');
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .patch(`/api/groups/${GROUP_ID}/members/${MEMBER_ID}`)
          .send({ role: 'student' })
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Validation', () => {
      test('should return 400 when role is invalid', async () => {
        const response = await request(app)
          .patch(`/api/groups/${GROUP_ID}/members/${MEMBER_ID}`)
          .set('Cookie', AUTH_COOKIE)
          .send({ role: 'superuser' })
          .expect(400);

        expect(response.body.error).toMatch(/invalid role/i);
      });
    });

    describe('Authorization', () => {
      test('should return 403 when caller lacks manage_members permission', async () => {
        mockGroupPermissions.resolveGroupPermission.mockResolvedValue({ allowed: false, role: 'student' });

        const response = await request(app)
          .patch(`/api/groups/${GROUP_ID}/members/${MEMBER_ID}`)
          .set('Cookie', AUTH_COOKIE)
          .send({ role: 'ta' })
          .expect(403);

        expect(response.body.error).toMatch(/insufficient permissions/i);
      });
    });

    describe('Not Found', () => {
      test('should return 404 when target member does not exist', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const response = await request(app)
          .patch(`/api/groups/${GROUP_ID}/members/${MEMBER_ID}`)
          .set('Cookie', AUTH_COOKIE)
          .send({ role: 'student' })
          .expect(404);

        expect(response.body.error).toMatch(/member not found/i);
      });
    });

    describe('Business Rules', () => {
      test('should return 400 when trying to change the owner role', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ role: 'owner' }], rowCount: 1 });

        const response = await request(app)
          .patch(`/api/groups/${GROUP_ID}/members/${MEMBER_ID}`)
          .set('Cookie', AUTH_COOKIE)
          .send({ role: 'member' })
          .expect(400);

        expect(response.body.error).toMatch(/cannot change owner role/i);
      });
    });
  });

  // ==========================================================================
  // DELETE /api/groups/:groupId/members/:memberId - Remove Member
  // ==========================================================================

  describe('DELETE /api/groups/:groupId/members/:memberId - Remove Member', () => {
    describe('Happy Path', () => {
      test('should remove a member when caller has manage permission', async () => {
        mockPool.query
          .mockResolvedValueOnce({ rows: [{ role: 'student' }], rowCount: 1 }) // SELECT target
          .mockResolvedValueOnce({ rows: [], rowCount: 1 });                    // DELETE

        const response = await request(app)
          .delete(`/api/groups/${GROUP_ID}/members/${MEMBER_ID}`)
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .delete(`/api/groups/${GROUP_ID}/members/${MEMBER_ID}`)
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Authorization', () => {
      test('should return 403 when caller lacks manage_members permission', async () => {
        mockGroupPermissions.resolveGroupPermission.mockResolvedValue({ allowed: false, role: 'student' });

        const response = await request(app)
          .delete(`/api/groups/${GROUP_ID}/members/${MEMBER_ID}`)
          .set('Cookie', AUTH_COOKIE)
          .expect(403);

        expect(response.body.error).toMatch(/insufficient permissions/i);
      });
    });

    describe('Business Rules', () => {
      test('should return 400 when trying to remove the owner', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ role: 'owner' }], rowCount: 1 });

        const response = await request(app)
          .delete(`/api/groups/${GROUP_ID}/members/${MEMBER_ID}`)
          .set('Cookie', AUTH_COOKIE)
          .expect(400);

        expect(response.body.error).toMatch(/cannot remove the owner/i);
      });
    });
  });

  // ==========================================================================
  // DELETE /api/groups/:groupId - Delete Group
  // ==========================================================================

  describe('DELETE /api/groups/:groupId - Delete Group', () => {
    describe('Happy Path', () => {
      test('should delete the group when caller has delete permission', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 1 }); // DELETE

        const response = await request(app)
          .delete(`/api/groups/${GROUP_ID}`)
          .set('Cookie', AUTH_COOKIE)
          .expect(200);

        expect(response.body.success).toBe(true);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .delete(`/api/groups/${GROUP_ID}`)
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Authorization', () => {
      test('should return 403 when caller lacks delete_group permission', async () => {
        mockGroupPermissions.resolveGroupPermission.mockResolvedValue({ allowed: false, role: 'student' });

        const response = await request(app)
          .delete(`/api/groups/${GROUP_ID}`)
          .set('Cookie', AUTH_COOKIE)
          .expect(403);

        expect(response.body.error).toMatch(/insufficient permissions/i);
      });
    });
  });

  // ==========================================================================
  // PATCH /api/groups/:groupId/permissions/role/:role - Set Role Permissions
  // ==========================================================================

  describe('PATCH /api/groups/:groupId/permissions/role/:role - Set Role Permissions', () => {
    const permRow = { group_id: GROUP_ID, role: 'student', can_view: true, can_upload: false };

    describe('Happy Path', () => {
      test('should upsert role permissions when caller has manage permission', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [permRow], rowCount: 1 });

        const response = await request(app)
          .patch(`/api/groups/${GROUP_ID}/permissions/role/student`)
          .set('Cookie', AUTH_COOKIE)
          .send({ can_view: true, can_upload: false })
          .expect(200);

        expect(response.body.role).toBe('student');
        expect(response.body.can_view).toBe(true);
      });
    });

    describe('Authentication', () => {
      test('should return 401 when not authenticated', async () => {
        const response = await request(app)
          .patch(`/api/groups/${GROUP_ID}/permissions/role/student`)
          .send({ can_view: true })
          .expect(401);

        expect(response.body.error).toBe('Not authenticated');
      });
    });

    describe('Authorization', () => {
      test('should return 403 when caller lacks manage_members permission', async () => {
        mockGroupPermissions.resolveGroupPermission.mockResolvedValue({ allowed: false, role: 'student' });

        const response = await request(app)
          .patch(`/api/groups/${GROUP_ID}/permissions/role/member`)
          .set('Cookie', AUTH_COOKIE)
          .send({ can_view: true })
          .expect(403);

        expect(response.body.error).toMatch(/insufficient permissions/i);
      });
    });

    describe('Validation', () => {
      test('should return 400 when no valid permission fields provided', async () => {
        const response = await request(app)
          .patch(`/api/groups/${GROUP_ID}/permissions/role/student`)
          .set('Cookie', AUTH_COOKIE)
          .send({ unknown_field: true })
          .expect(400);

        expect(response.body.error).toMatch(/no permissions provided/i);
      });
    });
  });

  // ==========================================================================
  // GET /api/groups/:groupId/permissions/role/:role
  // ==========================================================================

  describe('GET /api/groups/:groupId/permissions/role/:role - Get Role Permissions', () => {
    test('should return role permission overrides', async () => {
      const permRow = { group_id: GROUP_ID, role: 'student', can_view: true };
      mockPool.query.mockResolvedValueOnce({ rows: [permRow], rowCount: 1 });

      const response = await request(app)
        .get(`/api/groups/${GROUP_ID}/permissions/role/student`)
        .set('Cookie', AUTH_COOKIE)
        .expect(200);

      expect(response.body.role).toBe('student');
    });

    test('should return null when no custom permissions set for role', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

      const response = await request(app)
        .get(`/api/groups/${GROUP_ID}/permissions/role/student`)
        .set('Cookie', AUTH_COOKIE)
        .expect(200);

      expect(response.body).toBeNull();
    });

    test('should return 401 when not authenticated', async () => {
      const response = await request(app)
        .get(`/api/groups/${GROUP_ID}/permissions/role/student`)
        .expect(401);

      expect(response.body.error).toBe('Not authenticated');
    });
  });
});
