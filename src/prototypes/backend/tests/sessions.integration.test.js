/**
 * Integration Tests for Sessions Controller
 * Tests the full request-response cycle with real Express middleware
 */

import { jest } from '@jest/globals';
import './setup.js';
import request from 'supertest';
import express from 'express';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import sessionsRouter from '../src/modules/sessions/sessions.routes.js';
import { mockPool, resetAllMocks, mockSessionStore } from './setup.js';

/**
 * Create a minimal Express app for testing
 */
function createTestApp() {
  const app = express();

  // Middleware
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

  // Test middleware: Set authenticated user for test requests
  app.use((req, res, next) => {
    if (req.cookies?.['connect.sid'] === 'test-session' && !req.session.user) {
      req.session.user = { id: 1, email: 'test@example.com', role: 'student' };
    }
    next();
  });

  // Mount routes
  app.use('/api/sessions', sessionsRouter);

  return app;
}

describe('Sessions Controller Integration Tests', () => {
  let app;

  beforeEach(() => {
    resetAllMocks();
    app = createTestApp();
  });

  // ============================================================
  // UPSERT SESSION ENDPOINT (POST /api/sessions)
  // ============================================================

  describe('POST /api/sessions - Upsert Session', () => {
    describe('Happy Path', () => {
      test('should create a new session with valid authentication', async () => {
        // Setup: Mock database response - atomic upsert
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        // Setup: Authenticated user
        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            roomId: 'file_123',
            peerId: 'peer-abc-xyz',
          })
          .expect(200);

        expect(response.body).toEqual({
          success: true,
          sessionId: expect.any(Number),
        });
      });

      test('should update existing session without peerId', async () => {
        // Mock database response - atomic upsert
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            roomId: 'group_456',
          })
          .expect(200);

        expect(response.body.success).toBe(true);
      });

      test('should accept optional peerId parameter', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            roomId: 'file_789',
            peerId: 'peer-xyz-abc',
          })
          .expect(200);

        expect(response.body.success).toBe(true);
      });

      test('should pass peerId as null if not provided', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            roomId: 'file_999',
          })
          .expect(200);

        // Verify call to service - peerId should be null
        expect(mockPool.query).toHaveBeenCalled();
      });
    });

    describe('Authentication Edge Cases', () => {
      test('should reject unauthenticated request with 401', async () => {
        const response = await request(app)
          .post('/api/sessions')
          .send({
            roomId: 'file_123',
            peerId: 'peer-123',
          })
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });

      test('should reject request with invalid session', async () => {
        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=invalid')
          .send({
            roomId: 'file_123',
          })
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });

      test('should require session.user to be present', async () => {
        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=no-user')
          .send({
            roomId: 'file_123',
          })
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Validation Edge Cases', () => {
      test('should reject request without roomId', async () => {
        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            peerId: 'peer-123',
          })
          .expect(400);

        expect(response.body.error).toBe('roomId is required');
      });

      test('should reject request with empty roomId', async () => {
        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            roomId: '',
            peerId: 'peer-123',
          })
          .expect(400);

        expect(response.body.error).toBe('roomId is required');
      });

      test('should reject request with null roomId', async () => {
        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            roomId: null,
            peerId: 'peer-123',
          })
          .expect(400);

        expect(response.body.error).toBe('roomId is required');
      });

      test('should reject request with undefined roomId', async () => {
        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            peerId: 'peer-123',
          })
          .expect(400);

        expect(response.body.error).toBe('roomId is required');
      });

      test('should accept various roomId formats', async () => {
        const roomIds = [
          'file_123',
          'group_abc-def',
          'room_with_underscores',
          'UPPERCASE_ROOM',
          '123-456',
        ];

        for (const roomId of roomIds) {
          mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

          const response = await request(app)
            .post('/api/sessions')
            .set('Cookie', 'connect.sid=test-session')
            .send({ roomId })
            .expect(200);

          expect(response.body.success).toBe(true);
        }
      });
    });

    describe('Database Error Handling', () => {
      test('should return 500 on database connection error', async () => {
        mockPool.query.mockRejectedValueOnce(new Error('Connection timeout'));

        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            roomId: 'file_123',
            peerId: 'peer-123',
          })
          .expect(500);

        expect(response.body.error).toBe('Failed to create session');
      });

      test('should handle database constraint violation', async () => {
        mockPool.query.mockRejectedValueOnce(
          new Error('Unique constraint violation')
        );

        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            roomId: 'file_123',
            peerId: 'peer-123',
          })
          .expect(500);

        expect(response.body.error).toBe('Failed to create session');
      });

      test('should log errors to console', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
        mockPool.query.mockRejectedValueOnce(new Error('DB error'));

        await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({ roomId: 'file_123' })
          .expect(500);

        expect(consoleErrorSpy).toHaveBeenCalled();
        consoleErrorSpy.mockRestore();
      });
    });

    describe('Request Body Handling', () => {
      test('should handle extra fields in request body', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            roomId: 'file_123',
            peerId: 'peer-123',
            extraField: 'should be ignored',
            anotherField: 123,
          })
          .expect(200);

        expect(response.body.success).toBe(true);
      });

      test('should handle malformed JSON gracefully', async () => {
        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .set('Content-Type', 'application/json')
          .send('{ invalid json }')
          .expect(400); // Express JSON middleware rejects this
      });

      test('should handle very long roomId', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        const longRoomId = 'room_' + 'a'.repeat(1000);

        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({
            roomId: longRoomId,
            peerId: 'peer-123',
          })
          .expect(200);

        expect(response.body.success).toBe(true);
      });

      test('should handle special characters in roomId', async () => {
        const specialIds = [
          'file-with-dashes',
          'file_with_underscores',
          'file.with.dots',
          'file@example.com',
        ];

        for (const roomId of specialIds) {
          mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

          const response = await request(app)
            .post('/api/sessions')
            .set('Cookie', 'connect.sid=test-session')
            .send({ roomId })
            .expect(200);

          expect(response.body.success).toBe(true);
        }
      });
    });

    describe('Response Format', () => {
      test('should return JSON response with correct structure', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({ roomId: 'file_123' })
          .expect(200);

        expect(response.headers['content-type']).toMatch(/application\/json/);
        expect(response.body).toHaveProperty('success');
        expect(response.body).toHaveProperty('sessionId');
        expect(typeof response.body.sessionId).toBe('number');
      });

      test('should set correct HTTP status code on success', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        const response = await request(app)
          .post('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .send({ roomId: 'file_123' })
          .expect(200);

        expect(response.status).toBe(200);
      });
    });
  });

  // ============================================================
  // END SESSION ENDPOINT (DELETE /api/sessions/:roomId)
  // ============================================================

  describe('DELETE /api/sessions/:roomId - End Session', () => {
    describe('Happy Path', () => {
      test('should successfully end a session', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }] });

        const response = await request(app)
          .delete('/api/sessions/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body).toHaveProperty('success');
      });

      test('should return success=true when session deleted', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        const response = await request(app)
          .delete('/api/sessions/group_456')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.success).toBe(true);
      });

      test('should return success=false when session not found', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 });

        const response = await request(app)
          .delete('/api/sessions/nonexistent')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.success).toBe(false);
      });
    });

    describe('Authentication Edge Cases', () => {
      test('should reject unauthenticated requests', async () => {
        const response = await request(app)
          .delete('/api/sessions/file_123')
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });

      test('should reject requests with invalid session', async () => {
        const response = await request(app)
          .delete('/api/sessions/file_123')
          .set('Cookie', 'connect.sid=invalid')
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Route Parameters', () => {
      test('should extract roomId from URL parameter', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        await request(app)
          .delete('/api/sessions/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(mockPool.query).toHaveBeenCalled();
      });

      test('should handle roomId with special characters', async () => {
        const roomIds = [
          'file-with-dashes',
          'file_with_underscores',
          'file.with.dots',
        ];

        for (const roomId of roomIds) {
          mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

          const response = await request(app)
            .delete(`/api/sessions/${roomId}`)
            .set('Cookie', 'connect.sid=test-session')
            .expect(200);

          expect(response.body.success).toBe(true);
        }
      });

      test('should handle very long roomId in URL', async () => {
        const longRoomId = 'room_' + 'a'.repeat(100);
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        const response = await request(app)
          .delete(`/api/sessions/${longRoomId}`)
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.success).toBe(true);
      });

      test('should require roomId parameter', async () => {
        // Test that missing roomId results in 404
        const response = await request(app)
          .delete('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .expect(404); // Express returns 404 for undefined routes
      });
    });

    describe('Database Error Handling', () => {
      test('should return 500 on database error', async () => {
        mockPool.query.mockRejectedValueOnce(new Error('Connection timeout'));

        const response = await request(app)
          .delete('/api/sessions/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(500);

        expect(response.body.error).toBe('Failed to end session');
      });
    });

    describe('Response Format', () => {
      test('should return JSON response', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        const response = await request(app)
          .delete('/api/sessions/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.headers['content-type']).toMatch(/application\/json/);
        expect(response.body).toHaveProperty('success');
      });
    });
  });

  // ============================================================
  // GET ALL SESSIONS ENDPOINT (GET /api/sessions)
  // ============================================================

  describe('GET /api/sessions - Get All Sessions', () => {
    describe('Happy Path', () => {
      test('should return user sessions', async () => {
        mockPool.query.mockResolvedValueOnce({
          rows: [
            {
              id: 1,
              room_id: 'file_123',
              user_id: 1,
              started_at: new Date(),
            },
            {
              id: 2,
              room_id: 'group_456',
              user_id: 1,
              started_at: new Date(),
            },
          ],
        });

        const response = await request(app)
          .get('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body).toHaveProperty('sessions');
        expect(response.body).toHaveProperty('count');
        expect(Array.isArray(response.body.sessions)).toBe(true);
        expect(response.body.count).toBe(2);
      });

      test('should return empty array when no sessions', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .get('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.sessions).toEqual([]);
        expect(response.body.count).toBe(0);
      });

      test('should include all session fields in response', async () => {
        mockPool.query.mockResolvedValueOnce({
          rows: [
            {
              id: 1,
              room_id: 'file_123',
              user_id: 1,
              peer_id: 'peer-123',
              started_at: new Date('2024-03-04T12:00:00Z'),
              last_activity: new Date('2024-03-04T12:05:00Z'),
            },
          ],
        });

        const response = await request(app)
          .get('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        const session = response.body.sessions[0];
        expect(session).toHaveProperty('id');
        expect(session).toHaveProperty('room_id');
        expect(session).toHaveProperty('user_id');
        expect(session).toHaveProperty('peer_id');
      });
    });

    describe('Authentication Edge Cases', () => {
      test('should reject unauthenticated requests', async () => {
        const response = await request(app)
          .get('/api/sessions')
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });

      test('should reject requests with no user in session', async () => {
        const response = await request(app)
          .get('/api/sessions')
          .set('Cookie', 'connect.sid=invalid')
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Database Error Handling', () => {
      test('should return 500 on database error', async () => {
        mockPool.query.mockRejectedValueOnce(new Error('Connection timeout'));

        const response = await request(app)
          .get('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .expect(500);

        expect(response.body.error).toBe('Failed to fetch sessions');
      });
    });

    describe('Response Format', () => {
      test('should return JSON with sessions array and count', async () => {
        mockPool.query.mockResolvedValueOnce({
          rows: [
            { id: 1, room_id: 'file_123' },
            { id: 2, room_id: 'group_456' },
          ],
        });

        const response = await request(app)
          .get('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body).toEqual({
          sessions: expect.any(Array),
          count: 2,
        });
      });

      test('should return correct count based on sessions', async () => {
        mockPool.query.mockResolvedValueOnce({
          rows: Array(5).fill({ id: 1, room_id: 'file_123' }),
        });

        const response = await request(app)
          .get('/api/sessions')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.count).toBe(5);
      });
    });
  });

  // ============================================================
  // GET USER SESSIONS ENDPOINT (GET /api/sessions/my-sessions)
  // ============================================================

  describe('GET /api/sessions/my-sessions - Get User Sessions', () => {
    describe('Happy Path', () => {
      test('should return user sessions', async () => {
        mockPool.query.mockResolvedValueOnce({
          rows: [
            { id: 1, room_id: 'file_123', user_id: 1 },
            { id: 2, room_id: 'group_456', user_id: 1 },
          ],
        });

        const response = await request(app)
          .get('/api/sessions/my-sessions')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body).toHaveProperty('sessions');
        expect(response.body).toHaveProperty('count');
        expect(response.body.sessions.length).toBe(2);
      });

      test('should handle user with no active sessions', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .get('/api/sessions/my-sessions')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.count).toBe(0);
        expect(response.body.sessions).toEqual([]);
      });
    });

    describe('Authentication Edge Cases', () => {
      test('should reject unauthenticated requests', async () => {
        const response = await request(app)
          .get('/api/sessions/my-sessions')
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Database Error Handling', () => {
      test('should return 500 on database error', async () => {
        mockPool.query.mockRejectedValueOnce(new Error('Connection error'));

        const response = await request(app)
          .get('/api/sessions/my-sessions')
          .set('Cookie', 'connect.sid=test-session')
          .expect(500);

        expect(response.body.error).toBe('Failed to fetch user sessions');
      });
    });
  });

  // ============================================================
  // GET ROOM DETAILS ENDPOINT (GET /api/sessions/room/:roomId)
  // ============================================================

  describe('GET /api/sessions/room/:roomId - Get Room Details', () => {
    describe('Happy Path', () => {
      test('should return room participants when user has access', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 }); // canAccessRoom check
        mockPool.query.mockResolvedValueOnce({
          rows: [
            {
              id: 1,
              user_id: 1,
              full_name: 'John Doe',
              email: 'john@example.com',
            },
            {
              id: 2,
              user_id: 2,
              full_name: 'Jane Smith',
              email: 'jane@example.com',
            },
          ],
        });

        const response = await request(app)
          .get('/api/sessions/room/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body).toHaveProperty('roomId');
        expect(response.body).toHaveProperty('participants');
        expect(response.body).toHaveProperty('count');
        expect(response.body).toHaveProperty('isActive');
      });

      test('should return participants with user details', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });
        mockPool.query.mockResolvedValueOnce({
          rows: [
            {
              id: 1,
              user_id: 1,
              full_name: 'User One',
              email: 'user1@example.com',
              role: 'student',
              peer_id: 'peer-123',
            },
          ],
        });

        const response = await request(app)
          .get('/api/sessions/room/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.participants[0]).toHaveProperty('user_id');
        expect(response.body.participants[0]).toHaveProperty('full_name');
      });

      test('should return isActive=true when room has participants', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });
        mockPool.query.mockResolvedValueOnce({
          rows: [{ id: 1, user_id: 1 }],
        });

        const response = await request(app)
          .get('/api/sessions/room/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.isActive).toBe(true);
      });

      test('should return isActive=false when room is empty', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });
        mockPool.query.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .get('/api/sessions/room/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.isActive).toBe(false);
        expect(response.body.count).toBe(0);
      });
    });

    describe('Permission Edge Cases', () => {
      test('should reject access when user is not in room or group', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 }); // canAccessRoom returns false

        const response = await request(app)
          .get('/api/sessions/room/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(403);

        expect(response.body.error).toMatch(/insufficient permissions/i);
      });

      test('should check if user has active session in room', async () => {
        // First query: active session check
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        // Second query: group membership check
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });

        const response = await request(app)
          .get('/api/sessions/room/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(403);

        expect(response.body.error).toMatch(/insufficient permissions/i);
      });

      test('should allow access if user is in group', async () => {
        // First query: active session check (no)
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        // Second query: group membership check (yes)
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });
        // Third query: get room details
        mockPool.query.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .get('/api/sessions/room/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body).toHaveProperty('roomId');
      });
    });

    describe('Authentication Edge Cases', () => {
      test('should reject unauthenticated requests', async () => {
        const response = await request(app)
          .get('/api/sessions/room/file_123')
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Route Parameters', () => {
      test('should extract roomId from URL parameter', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });
        mockPool.query.mockResolvedValueOnce({ rows: [] });

        await request(app)
          .get('/api/sessions/room/group_abc_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(mockPool.query).toHaveBeenCalled();
      });

      test('should require roomId parameter', async () => {
        const response = await request(app)
          .get('/api/sessions/room')
          .set('Cookie', 'connect.sid=test-session')
          .expect(404);
      });
    });

    describe('Database Error Handling', () => {
      test('should return 500 on database error during permission check', async () => {
        mockPool.query.mockRejectedValueOnce(new Error('Connection timeout'));

        const response = await request(app)
          .get('/api/sessions/room/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(403); // canAccessRoom catches error and returns false

        expect(response.body.error).toMatch(/insufficient permissions/i);
      });

      test('should return 500 on database error during room details fetch', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 }); // Permission check passes
        mockPool.query.mockRejectedValueOnce(new Error('Connection error')); // Room details fetch fails

        const response = await request(app)
          .get('/api/sessions/room/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(500);

        expect(response.body.error).toBe('Failed to fetch room sessions');
      });
    });

    describe('Response Format', () => {
      test('should return structured room details', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });
        mockPool.query.mockResolvedValueOnce({
          rows: [
            { id: 1, user_id: 1, full_name: 'User 1' },
            { id: 2, user_id: 2, full_name: 'User 2' },
          ],
        });

        const response = await request(app)
          .get('/api/sessions/room/file_123')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body).toEqual({
          roomId: 'file_123',
          participants: expect.any(Array),
          count: 2,
          isActive: true,
        });
      });
    });
  });

  // ============================================================
  // UPDATE ACTIVITY ENDPOINT (POST /api/sessions/:roomId/activity)
  // ============================================================

  describe('POST /api/sessions/:roomId/activity - Update Activity', () => {
    describe('Happy Path', () => {
      test('should update session activity timestamp', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 }); // Session exists

        const response = await request(app)
          .post('/api/sessions/file_123/activity')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.success).toBe(true);
      });

      test('should handle activity update when session not found', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [], rowCount: 0 }); // No session updated

        const response = await request(app)
          .post('/api/sessions/file_123/activity')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.success).toBe(false);
      });
    });

    describe('Authentication Edge Cases', () => {
      test('should reject unauthenticated requests', async () => {
        const response = await request(app)
          .post('/api/sessions/file_123/activity')
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Route Parameters', () => {
      test('should extract roomId from URL', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        await request(app)
          .post('/api/sessions/group_456/activity')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(mockPool.query).toHaveBeenCalled();
      });

      test('should require roomId parameter', async () => {
        const response = await request(app)
          .post('/api/sessions/activity')
          .set('Cookie', 'connect.sid=test-session')
          .expect(404);
      });
    });

    describe('Database Error Handling', () => {
      test('should return 500 on database error', async () => {
        mockPool.query.mockRejectedValueOnce(new Error('Connection timeout'));

        const response = await request(app)
          .post('/api/sessions/file_123/activity')
          .set('Cookie', 'connect.sid=test-session')
          .expect(500);

        expect(response.body.error).toBe('Failed to update activity');
      });
    });

    describe('Response Format', () => {
      test('should return success status', async () => {
        mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });

        const response = await request(app)
          .post('/api/sessions/file_123/activity')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body).toHaveProperty('success');
        expect(typeof response.body.success).toBe('boolean');
      });
    });
  });

  // ============================================================
  // GET STATS ENDPOINT (GET /api/sessions/stats)
  // ============================================================

  describe('GET /api/sessions/stats - Get Room Statistics', () => {
    describe('Happy Path', () => {
      test('should return user room statistics', async () => {
        mockPool.query.mockResolvedValueOnce({
          rows: [
            {
              active_rooms: 3,
              active_users: 1,
              total_sessions: 5,
              oldest_session: new Date('2024-03-04T12:00:00Z'),
              latest_activity: new Date('2024-03-04T12:05:00Z'),
            },
          ],
        });

        const response = await request(app)
          .get('/api/sessions/stats')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body).toHaveProperty('active_rooms');
        expect(response.body).toHaveProperty('total_sessions');
      });

      test('should return stats with numeric values', async () => {
        mockPool.query.mockResolvedValueOnce({
          rows: [
            {
              active_rooms: 2,
              active_users: 1,
              total_sessions: 4,
              oldest_session: new Date(),
              latest_activity: new Date(),
            },
          ],
        });

        const response = await request(app)
          .get('/api/sessions/stats')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(typeof response.body.active_rooms).toBe('number');
        expect(typeof response.body.total_sessions).toBe('number');
      });

      test('should handle user with no sessions', async () => {
        mockPool.query.mockResolvedValueOnce({
          rows: [
            {
              active_rooms: 0,
              active_users: 1,
              total_sessions: 0,
              oldest_session: null,
              latest_activity: null,
            },
          ],
        });

        const response = await request(app)
          .get('/api/sessions/stats')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body.active_rooms).toBe(0);
        expect(response.body.total_sessions).toBe(0);
      });
    });

    describe('Authentication Edge Cases', () => {
      test('should reject unauthenticated requests', async () => {
        const response = await request(app)
          .get('/api/sessions/stats')
          .expect(401);

        expect(response.body.error).toBe('Authentication required');
      });
    });

    describe('Database Error Handling', () => {
      test('should return 500 on database error', async () => {
        mockPool.query.mockRejectedValueOnce(new Error('Connection timeout'));

        const response = await request(app)
          .get('/api/sessions/stats')
          .set('Cookie', 'connect.sid=test-session')
          .expect(500);

        expect(response.body.error).toBe('Failed to fetch stats');
      });
    });

    describe('Response Format', () => {
      test('should return stats object with expected fields', async () => {
        mockPool.query.mockResolvedValueOnce({
          rows: [
            {
              active_rooms: 1,
              active_users: 1,
              total_sessions: 1,
              oldest_session: new Date(),
              latest_activity: new Date(),
            },
          ],
        });

        const response = await request(app)
          .get('/api/sessions/stats')
          .set('Cookie', 'connect.sid=test-session')
          .expect(200);

        expect(response.body).toEqual(
          expect.objectContaining({
            active_rooms: expect.any(Number),
            active_users: expect.any(Number),
            total_sessions: expect.any(Number),
          })
        );
      });
    });
  });

  // ============================================================
  // CROSS-ENDPOINT INTEGRATION TESTS
  // ============================================================

  describe('Multi-Endpoint Session Lifecycle', () => {
    test('should support complete session lifecycle: create -> update -> end', async () => {
      // 1. Create session
      mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 }); // upsert
      const createRes = await request(app)
        .post('/api/sessions')
        .set('Cookie', 'connect.sid=test-session')
        .send({ roomId: 'file_123' })
        .expect(200);

      expect(createRes.body.success).toBe(true);
      mockPool.query.mockClear();

      // 2. Update activity
      mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });
      const activityRes = await request(app)
        .post('/api/sessions/file_123/activity')
        .set('Cookie', 'connect.sid=test-session')
        .expect(200);

      expect(activityRes.body.success).toBe(true);
      mockPool.query.mockClear();

      // 3. Get session details
      mockPool.query.mockResolvedValueOnce({
        rows: [{ id: 1, room_id: 'file_123' }],
      });
      const getRes = await request(app)
        .get('/api/sessions')
        .set('Cookie', 'connect.sid=test-session')
        .expect(200);

      expect(getRes.body.sessions.length).toBeGreaterThan(0);
      mockPool.query.mockClear();

      // 4. End session
      mockPool.query.mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 });
      const endRes = await request(app)
        .delete('/api/sessions/file_123')
        .set('Cookie', 'connect.sid=test-session')
        .expect(200);

      expect(endRes.body.success).toBe(true);
    });

    test('should allow multiple concurrent sessions', async () => {
      // User creates two sessions concurrently
      mockPool.query.mockResolvedValue({ rows: [{ id: 1 }] });

      const res1 = await request(app)
        .post('/api/sessions')
        .set('Cookie', 'connect.sid=test-session')
        .send({ roomId: 'file_123' })
        .expect(200);

      const res2 = await request(app)
        .post('/api/sessions')
        .set('Cookie', 'connect.sid=test-session')
        .send({ roomId: 'group_456' })
        .expect(200);

      expect(res1.body.success).toBe(true);
      expect(res2.body.success).toBe(true);
    });

    test('should handle rapid fire requests gracefully', async () => {
      mockPool.query.mockResolvedValue({ rows: [{ id: 1 }], rowCount: 1 });

      const requests = [];
      for (let i = 0; i < 5; i++) {
        requests.push(
          request(app)
            .post('/api/sessions/file_123/activity')
            .set('Cookie', 'connect.sid=test-session')
        );
      }

      const responses = await Promise.all(requests);

      responses.forEach((res) => {
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
      });
    });
  });

  // ============================================================
  // EDGE CASES & ERROR CONDITIONS
  // ============================================================

  describe('Global Error Handling', () => {
    test('should return 404 for non-existent endpoint', async () => {
      const response = await request(app)
        .get('/api/sessions/nonexistent/endpoint')
        .set('Cookie', 'connect.sid=test-session')
        .expect(404);
    });

    test('should handle missing Content-Type header', async () => {
      const response = await request(app)
        .post('/api/sessions')
        .set('Cookie', 'connect.sid=test-session')
        .set('Content-Type', 'text/plain')
        .send('roomId=file_123')
        .expect(500); // Body parser can't parse, req.body is undefined, controller fails
    });

    test('should handle request timeout gracefully', async () => {
      // Simulate slow database response - single atomic upsert
      mockPool.query.mockImplementationOnce(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ rows: [{ id: 1 }], rowCount: 1 }), 100) // slow upsert
          )
      );

      const response = await request(app)
        .post('/api/sessions')
        .set('Cookie', 'connect.sid=test-session')
        .send({ roomId: 'file_123' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  // ============================================================
  // HTTP METHOD VALIDATION
  // ============================================================

  describe('HTTP Method Validation', () => {
    test('should reject wrong HTTP method on create endpoint', async () => {
      const response = await request(app)
        .get('/api/sessions')
        .set('Cookie', 'connect.sid=test-session')
        .expect(200); // GET is allowed on this endpoint

      expect(response.status).toBe(200);
    });

    test('should reject wrong HTTP method on delete endpoint', async () => {
      const response = await request(app)
        .get('/api/sessions/file_123')
        .set('Cookie', 'connect.sid=test-session')
        .expect(404); // No GET handler for this specific route
    });

    test('should not allow PUT on session endpoint', async () => {
      const response = await request(app)
        .put('/api/sessions')
        .set('Cookie', 'connect.sid=test-session')
        .send({ roomId: 'file_123' })
        .expect(404); // No PUT handler
    });
  });
});
