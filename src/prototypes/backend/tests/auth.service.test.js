/**
 * Tests for auth.service.js
 * Tests authentication service layer functions with comprehensive edge cases
 */

import { jest } from '@jest/globals';
import './setup.js';
import {
  startRegistrationService,
  verifyRegistrationService,
  resendRegisterCodeService,
  login,
  mfaVerify,
} from '../src/modules/auth/auth.service.js';

// Mock redis
import redisClient from '../src/config/redis.js';

export const tempRegistrations = new Map();

redisClient.setEx = jest.fn(async (key, ttl, value) => {
  const parsed = JSON.parse(value);
  parsed.expiresAt = Date.now() + (ttl * 1000);
  tempRegistrations.set(key.replace('reg:', ''), parsed);
});
redisClient.get = jest.fn(async (key) => {
  const val = tempRegistrations.get(key.replace('reg:', ''));
  if (val && val.expiresAt < Date.now()) {
    tempRegistrations.delete(key.replace('reg:', ''));
    return null;
  }
  return val ? JSON.stringify(val) : null;
});
redisClient.del = jest.fn(async (key) => {
  tempRegistrations.delete(key.replace('reg:', ''));
});
import {
  resetAllMocks,
  testData,
  mockPool,
  mockSendMfaEmail,
  mockBcrypt,
  mockJwt,
  setupSuccessfulRegistrationMocks,
} from './setup.js';

describe('Auth Service', () => {
  beforeEach(() => {
    resetAllMocks();
    tempRegistrations.clear();
  });

  // ============================================================
  // START REGISTRATION SERVICE TESTS
  // ============================================================

  describe('startRegistrationService', () => {
    describe('Happy Path', () => {
      test('should successfully initiate registration with valid input', async () => {
        setupSuccessfulRegistrationMocks();

        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          testData.validUser.password
        );

        expect(result.status).toBe('VERIFY_EMAIL');
        expect(result.registerToken).toBeDefined();
        expect(result.emailSent).toBe(true);
        // Code is NOT exposed when email sends successfully (production safety)
        expect(result.code).toBeUndefined();
      });

      test('should create temporary registration record', async () => {
        setupSuccessfulRegistrationMocks();

        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          testData.validUser.password
        );

        const storedRecord = tempRegistrations.get(result.registerToken);
        expect(storedRecord).toBeDefined();
        expect(storedRecord.name).toBe(testData.validUser.name);
        expect(storedRecord.email).toBe(testData.validUser.email);
        expect(storedRecord.code).toBeDefined();
        expect(storedRecord.expiresAt).toBeDefined();
      });

      test('should hash password before storing', async () => {
        setupSuccessfulRegistrationMocks();

        await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          testData.validUser.password
        );

        expect(mockBcrypt.hash).toHaveBeenCalledWith(testData.validUser.password, 12);
      });

      test('should set token expiration to 30 minutes', async () => {
        setupSuccessfulRegistrationMocks();
        const before = Date.now();

        await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          testData.validUser.password
        );

        const after = Date.now();
        const storedRecord = Array.from(tempRegistrations.values())[0];
        const expiresIn = storedRecord.expiresAt - after;

        expect(expiresIn).toBeGreaterThanOrEqual(30 * 60 * 1000 - 100); // ~30 min
        expect(expiresIn).toBeLessThanOrEqual(30 * 60 * 1000 + 100);
      });

      test('should send verification email', async () => {
        setupSuccessfulRegistrationMocks();

        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          testData.validUser.password
        );

        // Email is called with the email and a 6-digit code (generated internally)
        expect(mockSendMfaEmail).toHaveBeenCalledWith(
          testData.validUser.email,
          expect.stringMatching(/^\d{6}$/) // 6-digit code
        );
      });
    });

    describe('Name Validation Edge Cases', () => {
      test('should reject name with only 1 character', async () => {
        const result = await startRegistrationService(
          'J',
          testData.validUser.email,
          testData.validUser.password
        );

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/at least 2 characters/i);
      });

      test('should reject whitespace-only name', async () => {
        const result = await startRegistrationService(
          '   ',
          testData.validUser.email,
          testData.validUser.password
        );

        expect(result.error).toBeTruthy();
      });

      test('should accept name with special characters', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result = await startRegistrationService(
          "O'Brien-Smith",
          testData.validUser.email,
          testData.validUser.password
        );

        expect(result.error).toBeFalsy();
      });

      test('should accept name with unicode characters', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result = await startRegistrationService(
          'José García',
          testData.validUser.email,
          testData.validUser.password
        );

        expect(result.error).toBeFalsy();
      });

      test('should accept name with numbers', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result = await startRegistrationService(
          'John Doe 123',
          testData.validUser.email,
          testData.validUser.password
        );

        expect(result.error).toBeFalsy();
      });
    });

    describe('Email Uniqueness Edge Cases', () => {
      test('should reject email that already exists', async () => {
        // Email already exists
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });

        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          testData.validUser.password
        );

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/already exists/i);
      });

      test('should accept email with + (plus addressing)', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result = await startRegistrationService(
          testData.validUser.name,
          'john+tag@example.com',
          testData.validUser.password
        );

        expect(result.error).toBeFalsy();
      });

      test('should accept email with subdomain', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result = await startRegistrationService(
          testData.validUser.name,
          'john@mail.example.co.uk',
          testData.validUser.password
        );

        expect(result.error).toBeFalsy();
      });

      test('should accept very long email (250+ chars)', async () => {
        const longEmail = 'a'.repeat(200) + '@example.com';
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result = await startRegistrationService(
          testData.validUser.name,
          longEmail,
          testData.validUser.password
        );

        expect(result.error).toBeFalsy();
      });

      test('should reject email without @', async () => {
        const result = await startRegistrationService(
          testData.validUser.name,
          'johnexample.com',
          testData.validUser.password
        );

        expect(result.error).toBeTruthy();
      });

      test('should check email uniqueness with database query', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          testData.validUser.password
        );

        expect(mockPool.query).toHaveBeenCalledWith(
          'SELECT id FROM users WHERE email=$1',
          [testData.validUser.email]
        );
      });
    });

    describe('Password Policy Edge Cases', () => {
      test('should reject password shorter than 12 characters', async () => {
        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          'Short1@'
        );

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/at least 12 characters/i);
      });

      test('should reject password without uppercase', async () => {
        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          'password123!@#'
        );

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/uppercase/i);
      });

      test('should reject password without lowercase', async () => {
        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          'PASSWORD123!@#'
        );

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/lowercase/i);
      });

      test('should reject password without number', async () => {
        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          'Password!@#abc'
        );

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/number/i);
      });

      test('should reject password without special character', async () => {
        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          'Password123abc'
        );

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/special character/i);
      });

      test('should accept password with spaces if other requirements met', async () => {
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          'Pass word 123!@'
        );

        expect(result.error).toBeFalsy();
      });
    });

    describe('Email Service Edge Cases', () => {
      test('should handle email send failure in dev mode gracefully', async () => {
        process.env.NODE_ENV = 'development';
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: false, error: 'SMTP error' });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          testData.validUser.password
        );

        expect(result.status).toBe('VERIFY_EMAIL');
        expect(result.emailSent).toBe(false);
        expect(result.code).toBeDefined(); // Dev mode still returns code
      });

      test('should fail hard on email send in production', async () => {
        process.env.NODE_ENV = 'production';
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ error: 'SMTP error' });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          testData.validUser.password
        );

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/failed to send/i);
      });

      process.env.NODE_ENV = 'test'; // Reset
    });

    describe('Verification Code Generation', () => {
      test('should generate 6-digit verification code', async () => {
        // Mock email to FAIL so code gets exposed for dev use
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: false });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result = await startRegistrationService(
          testData.validUser.name,
          testData.validUser.email,
          testData.validUser.password
        );

        // Code should be exposed when email send fails
        expect(result.code).toMatch(/^\d{6}$/);
      });

      test('should generate random codes (not sequential)', async () => {
        // First registration - email fails so code is exposed
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: false });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result1 = await startRegistrationService(
          testData.validUser.name,
          'user1@example.com',
          testData.validUser.password
        );

        tempRegistrations.clear();

        // Second registration - email fails so code is exposed
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: false });
        mockBcrypt.hash.mockResolvedValueOnce('hashedPassword');

        const result2 = await startRegistrationService(
          testData.validUser.name,
          'user2@example.com',
          testData.validUser.password
        );

        // Both codes should be defined and different
        expect(result1.code).toBeDefined();
        expect(result2.code).toBeDefined();
        expect(result1.code).not.toBe(result2.code);
      });
    });

    describe('Database Errors', () => {
      test('should handle database connection error', async () => {
        mockPool.query.mockRejectedValueOnce(new Error('Connection timeout'));

        await expect(
          startRegistrationService(
            testData.validUser.name,
            testData.validUser.email,
            testData.validUser.password
          )
        ).rejects.toThrow('Connection timeout');
      });

      test('should not create temp record if email check fails', async () => {
        mockPool.query.mockRejectedValueOnce(new Error('DB error'));

        await expect(
          startRegistrationService(
            testData.validUser.name,
            testData.validUser.email,
            testData.validUser.password
          )
        ).rejects.toThrow();

        expect(tempRegistrations.size).toBe(0);
      });
    });
  });

  // ============================================================
  // VERIFY REGISTRATION SERVICE TESTS
  // ============================================================

  describe('verifyRegistrationService', () => {
    describe('Happy Path', () => {
      test('should successfully verify email and create user', async () => {
        // Setup: Create registration record
        const registerToken = 'test-token-123';
        const code = '123456';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        mockPool.query.mockResolvedValueOnce({ rowCount: 1 }); // User created

        const result = await verifyRegistrationService(registerToken, code);

        expect(result.success).toBe(true);
        expect(result.error).toBeFalsy();
      });

      test('should insert user into database with correct data', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });

        await verifyRegistrationService(registerToken, code);

        expect(mockPool.query).toHaveBeenCalledWith(
          expect.stringContaining('INSERT INTO users'),
          [testData.validUser.name, testData.validUser.email, 'hashedPassword123']
        );
      });

      test('should delete temporary registration record after verification', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });

        await verifyRegistrationService(registerToken, code);

        expect(tempRegistrations.has(registerToken)).toBe(false);
      });
    });

    describe('Token Validation Edge Cases', () => {
      test('should reject non-existent token', async () => {
        const result = await verifyRegistrationService('invalid-token', '123456');

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/invalid or expired token/i);
      });

      test('should reject null token', async () => {
        const result = await verifyRegistrationService(null, '123456');

        expect(result.error).toBeTruthy();
      });

      test('should reject empty token', async () => {
        const result = await verifyRegistrationService('', '123456');

        expect(result.error).toBeTruthy();
      });

      test('should reject token that is expired (> 30 minutes old)', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() - 1000, // Expired 1 second ago
        });

        const result = await verifyRegistrationService(registerToken, code);

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/invalid or expired token/i);
      });

      test('should accept token that is just about to expire', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 1000, // Expires in 1 second
        });

        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });

        const result = await verifyRegistrationService(registerToken, code);

        expect(result.success).toBe(true);
      });
    });

    describe('Code Validation Edge Cases', () => {
      test('should reject incorrect verification code', async () => {
        const registerToken = 'test-token-123';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code: '123456',
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        const result = await verifyRegistrationService(registerToken, '999999');

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/incorrect verification code/i);
      });

      test('should reject code that is close but not exact', async () => {
        const registerToken = 'test-token-123';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code: '123456',
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        const result = await verifyRegistrationService(registerToken, '123457');

        expect(result.error).toBeTruthy();
      });

      test('should reject null code', async () => {
        const registerToken = 'test-token-123';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code: '123456',
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        const result = await verifyRegistrationService(registerToken, null);

        expect(result.error).toBeTruthy();
      });

      test('should reject empty code', async () => {
        const registerToken = 'test-token-123';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code: '123456',
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        const result = await verifyRegistrationService(registerToken, '');

        expect(result.error).toBeTruthy();
      });

      test('should treat code as string (not convert number to string)', async () => {
        const registerToken = 'test-token-123';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code: '123456',
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });

        // Code stored as string, should work with string input
        const result = await verifyRegistrationService(registerToken, '123456');
        expect(result.success).toBe(true);
      });
    });

    describe('Database Errors', () => {
      test('should handle database error during user creation', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        mockPool.query.mockRejectedValueOnce(new Error('Unique constraint violation'));

        await expect(
          verifyRegistrationService(registerToken, code)
        ).rejects.toThrow('Unique constraint violation');
      });

      test('should NOT delete temp record if database insert fails', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        mockPool.query.mockRejectedValueOnce(new Error('DB error'));

        try {
          await verifyRegistrationService(registerToken, code);
        } catch (e) {
          // Expected
        }

        expect(tempRegistrations.has(registerToken)).toBe(true);
      });
    });
  });

  // ============================================================
  // RESEND REGISTER CODE SERVICE TESTS
  // ============================================================

  describe('resendRegisterCodeService', () => {
    describe('Happy Path', () => {
      test('should successfully resend verification code', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });

        const result = await resendRegisterCodeService(registerToken);

        expect(result.success).toBe(true);
        expect(result.emailSent).toBe(true);
      });

      test('should update lastSent timestamp', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';
        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        const before = Date.now();

        await resendRegisterCodeService(registerToken);

        const after = Date.now();
        const record = tempRegistrations.get(registerToken);

        expect(record.lastSent).toBeGreaterThanOrEqual(before);
        expect(record.lastSent).toBeLessThanOrEqual(after);
      });
    });

    describe('Rate Limiting Edge Cases', () => {
      test('should reject resend within 10 seconds of previous send', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';
        const now = Date.now();

        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
          lastSent: now - 5000, // Sent 5 seconds ago
        });

        const result = await resendRegisterCodeService(registerToken);

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/please wait/i);
      });

      test('should allow resend after exactly 10 seconds', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';
        const now = Date.now();

        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
          lastSent: now - 10000, // Sent exactly 10 seconds ago
        });

        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });

        const result = await resendRegisterCodeService(registerToken);

        expect(result.success).toBe(true);
      });

      test('should allow resend on first call (no lastSent)', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';

        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
          // No lastSent property
        });

        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });

        const result = await resendRegisterCodeService(registerToken);

        expect(result.success).toBe(true);
      });

      test('should prevent rapid-fire resend attempts', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';
        const now = Date.now();

        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
          lastSent: now - 1000, // 1 second ago
        });

        const result1 = await resendRegisterCodeService(registerToken);
        const result2 = await resendRegisterCodeService(registerToken);

        expect(result1.error).toBeTruthy();
        expect(result2.error).toBeTruthy();
      });
    });

    describe('Token Validation Edge Cases', () => {
      test('should reject non-existent token', async () => {
        const result = await resendRegisterCodeService('invalid-token');

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/invalid token/i);
      });

      test('should reject null token', async () => {
        const result = await resendRegisterCodeService(null);

        expect(result.error).toBeTruthy();
      });

      test('should reject empty token', async () => {
        const result = await resendRegisterCodeService('');

        expect(result.error).toBeTruthy();
      });
    });

    describe('Email Service Edge Cases', () => {
      test('should handle email send failure in dev mode', async () => {
        process.env.NODE_ENV = 'development';
        const registerToken = 'test-token-123';
        const code = '123456';

        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        mockSendMfaEmail.mockResolvedValueOnce({ sent: false, error: 'SMTP error' });

        const result = await resendRegisterCodeService(registerToken);

        expect(result.success).toBe(true);
        expect(result.emailSent).toBe(false);
        expect(result.code).toBeDefined(); // Dev mode returns code
      });

      test('should fail on email send error in production', async () => {
        process.env.NODE_ENV = 'production';
        const registerToken = 'test-token-123';
        const code = '123456';

        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        mockSendMfaEmail.mockResolvedValueOnce({ error: 'SMTP error' });

        const result = await resendRegisterCodeService(registerToken);

        expect(result.error).toBeTruthy();
        expect(result.error).toMatch(/failed to send/i);
      });

      test('should handle email send exceptions', async () => {
        const registerToken = 'test-token-123';
        const code = '123456';

        tempRegistrations.set(registerToken, {
          name: testData.validUser.name,
          email: testData.validUser.email,
          passwordHash: 'hashedPassword123',
          code,
          expiresAt: Date.now() + 30 * 60 * 1000,
        });

        mockSendMfaEmail.mockRejectedValueOnce(new Error('SMTP connection timeout'));

        const result = await resendRegisterCodeService(registerToken);

        expect(result.error).toBeTruthy();
      });

      process.env.NODE_ENV = 'test'; // Reset
    });
  });

  // ============================================================
  // LOGIN SERVICE TESTS
  // ============================================================

  describe('login', () => {
    describe('Happy Path - No MFA', () => {
      test('should successfully login user without MFA', async () => {
        const mockReq = {
          body: {
            email: testData.validUser.email,
            password: testData.validUser.password,
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              full_name: 'John Doe',
              email: testData.validUser.email,
              password_hash: 'hashedPassword123',
              role: 'user',
              mfa_enabled: false,
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(true);

        await login(mockReq, mockRes);

        expect(mockRes.json).toHaveBeenCalledWith({
          ok: true,
          user: expect.objectContaining({
            id: 1,
            email: testData.validUser.email,
            full_name: 'John Doe',
            role: 'user',
          }),
        });

        expect(mockReq.session.user).toBeDefined();
        expect(mockReq.session.user.email).toBe(testData.validUser.email);
      });

      test('should create session for user without MFA', async () => {
        const mockReq = {
          body: {
            email: testData.validUser.email,
            password: testData.validUser.password,
          },
          session: {},
        };

        const mockRes = {
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              full_name: 'John Doe',
              email: testData.validUser.email,
              password_hash: 'hashedPassword123',
              role: 'user',
              mfa_enabled: false,
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(true);

        await login(mockReq, mockRes);

        expect(mockReq.session.user).toEqual(
          expect.objectContaining({
            id: 1,
            email: testData.validUser.email,
          })
        );
      });
    });

    describe('Happy Path - With MFA', () => {
      test('should require MFA verification for user with MFA enabled', async () => {
        const mockReq = {
          body: {
            email: testData.validUser.email,
            password: testData.validUser.password,
          },
          session: {},
        };

        const mockRes = {
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              full_name: 'John Doe',
              email: testData.validUser.email,
              password_hash: 'hashedPassword123',
              role: 'user',
              mfa_enabled: true,
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(true);
        mockBcrypt.hash.mockResolvedValueOnce('hashedCode123');
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 }); // MFA code inserted
        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        mockJwt.sign.mockReturnValueOnce('mock_mfa_token_xyz');

        await login(mockReq, mockRes);

        expect(mockRes.json).toHaveBeenCalledWith(
          expect.objectContaining({
            status: 'MFA_REQUIRED',
            mfaToken: expect.any(String),
          })
        );

        expect(mockReq.session.user).toBeUndefined(); // Session not created yet
      });

      test('should generate MFA code and send email', async () => {
        const mockReq = {
          body: {
            email: testData.validUser.email,
            password: testData.validUser.password,
          },
          session: {},
        };

        const mockRes = {
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              full_name: 'John Doe',
              email: testData.validUser.email,
              password_hash: 'hashedPassword123',
              role: 'user',
              mfa_enabled: true,
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(true);
        mockBcrypt.hash.mockResolvedValueOnce('hashedCode123');
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        mockJwt.sign.mockReturnValueOnce('mock_mfa_token_xyz');

        await login(mockReq, mockRes);

        expect(mockBcrypt.hash).toHaveBeenCalled();
        // Query only passes user_id and code_hash; 'login' and expires_at are hardcoded in SQL
        expect(mockPool.query).toHaveBeenCalledWith(
          expect.stringContaining('INSERT INTO mfa_codes'),
          [1, 'hashedCode123']
        );
        expect(mockSendMfaEmail).toHaveBeenCalled();
      });

      test('should issue JWT token for MFA with 10 minute expiration', async () => {
        const mockReq = {
          body: {
            email: testData.validUser.email,
            password: testData.validUser.password,
          },
          session: {},
        };

        const mockRes = {
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              full_name: 'John Doe',
              email: testData.validUser.email,
              password_hash: 'hashedPassword123',
              role: 'user',
              mfa_enabled: true,
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(true);
        mockBcrypt.hash.mockResolvedValueOnce('hashedCode123');
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });
        mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
        mockJwt.sign.mockReturnValueOnce('mock_mfa_token_xyz');

        await login(mockReq, mockRes);

        expect(mockJwt.sign).toHaveBeenCalledWith(
          expect.objectContaining({
            sub: 1,
            purpose: 'mfa-login',
          }),
          process.env.MFA_TOKEN_SECRET,
          { expiresIn: '10m' }
        );
      });
    });

    describe('Invalid Credentials Edge Cases', () => {
      test('should reject login with non-existent email', async () => {
        const mockReq = {
          body: {
            email: 'nonexistent@example.com',
            password: testData.validUser.password,
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockResolvedValueOnce({ rowCount: 0 }); // No user found

        await login(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockRes.json).toHaveBeenCalledWith(
          expect.objectContaining({
            error: 'Invalid credentials',
          })
        );
      });

      test('should reject login with wrong password', async () => {
        const mockReq = {
          body: {
            email: testData.validUser.email,
            password: 'wrongPassword123!',
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              email: testData.validUser.email,
              password_hash: 'hashedPassword123',
              mfa_enabled: false,
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(false); // Password doesn't match

        await login(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockRes.json).toHaveBeenCalledWith(
          expect.objectContaining({
            error: 'Invalid credentials',
          })
        );
      });

      test('should not reveal if email exists (use generic error message)', async () => {
        const mockReq = {
          body: {
            email: 'nonexistent@example.com',
            password: 'SomePassword123!',
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });

        await login(mockReq, mockRes);

        const response = mockRes.json.mock.calls[0][0];
        expect(response.error).toBe('Invalid credentials'); // Generic, not "user not found"
      });

      test('should compare password using bcrypt', async () => {
        const mockReq = {
          body: {
            email: testData.validUser.email,
            password: testData.validUser.password,
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              email: testData.validUser.email,
              password_hash: '$2b$12$hashedPassword123',
              mfa_enabled: false,
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(false);

        await login(mockReq, mockRes);

        expect(mockBcrypt.compare).toHaveBeenCalledWith(
          testData.validUser.password,
          '$2b$12$hashedPassword123'
        );
      });
    });

    describe('Database Errors', () => {
      test('should handle database connection error', async () => {
        const mockReq = {
          body: {
            email: testData.validUser.email,
            password: testData.validUser.password,
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockRejectedValueOnce(new Error('Connection timeout'));

        await login(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith(
          expect.objectContaining({
            error: 'Server error.',
          })
        );
      });
    });

    describe('Email Validation', () => {
      test('should handle email with spaces gracefully', async () => {
        const mockReq = {
          body: {
            email: ' john@example.com ',
            password: testData.validUser.password,
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockResolvedValueOnce({ rowCount: 0 });

        await login(mockReq, mockRes);

        expect(mockPool.query).toHaveBeenCalledWith(
          expect.any(String),
          [' john@example.com '] // Currently doesn't trim (potential improvement)
        );
      });

      test('should accept email with plus addressing', async () => {
        const mockReq = {
          body: {
            email: 'john+tag@example.com',
            password: testData.validUser.password,
          },
          session: {},
        };

        const mockRes = {
          json: jest.fn().mockReturnThis(),
        };

        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              email: 'john+tag@example.com',
              password_hash: 'hashedPassword123',
              mfa_enabled: false,
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(true);

        await login(mockReq, mockRes);

        expect(mockPool.query).toHaveBeenCalledWith(
          expect.any(String),
          ['john+tag@example.com']
        );
      });
    });
  });

  // ============================================================
  // MFA VERIFY SERVICE TESTS
  // ============================================================

  describe('mfaVerify', () => {
    describe('Happy Path', () => {
      test('should successfully verify MFA code and create session', async () => {
        const mockReq = {
          body: {
            code: '123456',
            mfaToken: 'mock_mfa_token_xyz',
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockJwt.verify.mockReturnValueOnce({ sub: 1, purpose: 'mfa-login' });
        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              user_id: 1,
              code_hash: '$2b$10$hashedCode123',
              consumed: false,
              expires_at: new Date(Date.now() + 5 * 60 * 1000),
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(true);
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 }); // Code marked consumed
        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              full_name: 'John Doe',
              email: 'john@example.com',
              role: 'user',
            },
          ],
        });

        await mfaVerify(mockReq, mockRes);

        expect(mockRes.json).toHaveBeenCalledWith({
          ok: true,
          user: expect.objectContaining({
            id: 1,
            email: 'john@example.com',
          }),
        });

        expect(mockReq.session.user).toBeDefined();
      });

      test('should mark MFA code as consumed', async () => {
        const mockReq = {
          body: {
            code: '123456',
            mfaToken: 'mock_mfa_token_xyz',
          },
          session: {},
        };

        const mockRes = {
          json: jest.fn().mockReturnThis(),
        };

        mockJwt.verify.mockReturnValueOnce({ sub: 1, purpose: 'mfa-login' });
        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              user_id: 1,
              code_hash: '$2b$10$hashedCode123',
              consumed: false,
              expires_at: new Date(Date.now() + 5 * 60 * 1000),
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(true);
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });
        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              full_name: 'John Doe',
              email: 'john@example.com',
              role: 'user',
            },
          ],
        });

        await mfaVerify(mockReq, mockRes);

        expect(mockPool.query).toHaveBeenCalledWith(
          expect.stringContaining('UPDATE mfa_codes SET consumed'),
          expect.any(Array)
        );
      });
    });

    describe('Invalid Token Edge Cases', () => {
      test('should reject invalid or expired JWT token', async () => {
        const mockReq = {
          body: {
            code: '123456',
            mfaToken: 'invalid_token',
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockJwt.verify.mockImplementationOnce(() => {
          throw new Error('Invalid token');
        });

        await mfaVerify(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
      });

      test('should reject null token', async () => {
        const mockReq = {
          body: {
            code: '123456',
            mfaToken: null,
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockJwt.verify.mockImplementationOnce(() => {
          throw new Error('Invalid token');
        });

        await mfaVerify(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalled();
      });
    });

    describe('Code Validation Edge Cases', () => {
      test('should reject expired MFA code (> 5 minutes old)', async () => {
        const mockReq = {
          body: {
            code: '123456',
            mfaToken: 'mock_mfa_token_xyz',
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockJwt.verify.mockReturnValueOnce({ sub: 1 });
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 }); // No valid code found

        await mfaVerify(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockRes.json).toHaveBeenCalledWith(
          expect.objectContaining({
            error: 'Code expired',
          })
        );
      });

      test('should reject incorrect MFA code', async () => {
        const mockReq = {
          body: {
            code: '999999',
            mfaToken: 'mock_mfa_token_xyz',
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockJwt.verify.mockReturnValueOnce({ sub: 1 });
        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              code_hash: '$2b$10$hashedCode123',
              expires_at: new Date(Date.now() + 5 * 60 * 1000),
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(false);

        await mfaVerify(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(401);
        expect(mockRes.json).toHaveBeenCalledWith(
          expect.objectContaining({
            error: 'Invalid code',
          })
        );
      });

      test('should prevent code reuse (consumed flag)', async () => {
        const mockReq = {
          body: {
            code: '123456',
            mfaToken: 'mock_mfa_token_xyz',
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockJwt.verify.mockReturnValueOnce({ sub: 1 });
        // Only finds unconsumed codes
        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              code_hash: '$2b$10$hashedCode123',
              consumed: false,
              expires_at: new Date(Date.now() + 5 * 60 * 1000),
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(true);
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 }); // Mark consumed

        // Second attempt
        mockJwt.verify.mockReturnValueOnce({ sub: 1 });
        mockPool.query.mockResolvedValueOnce({ rowCount: 0 }); // No unconsumed code

        await mfaVerify(mockReq, mockRes);
        // First verification succeeds
        expect(mockRes.json).toHaveBeenCalled();

        // Reset for second attempt
        mockRes.json.mockClear();
        mockRes.status.mockClear();

        await mfaVerify(mockReq, mockRes);
        // Second attempt fails
        expect(mockRes.status).toHaveBeenCalledWith(401);
      });

      test('should reject null code', async () => {
        const mockReq = {
          body: {
            code: null,
            mfaToken: 'mock_mfa_token_xyz',
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockJwt.verify.mockReturnValueOnce({ sub: 1 });
        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [
            {
              id: 1,
              code_hash: '$2b$10$hashedCode123',
              expires_at: new Date(Date.now() + 5 * 60 * 1000),
            },
          ],
        });

        mockBcrypt.compare.mockResolvedValueOnce(false);

        await mfaVerify(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(401);
      });
    });

    describe('Database Errors', () => {
      test('should handle database error during code verification', async () => {
        const mockReq = {
          body: {
            code: '123456',
            mfaToken: 'mock_mfa_token_xyz',
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockJwt.verify.mockReturnValueOnce({ sub: 1 });
        mockPool.query.mockRejectedValueOnce(new Error('Connection timeout'));

        await mfaVerify(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
      });

      test('should handle error retrieving user details', async () => {
        const mockReq = {
          body: {
            code: '123456',
            mfaToken: 'mock_mfa_token_xyz',
          },
          session: {},
        };

        const mockRes = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn().mockReturnThis(),
        };

        mockJwt.verify.mockReturnValueOnce({ sub: 1 });
        mockPool.query.mockResolvedValueOnce({
          rowCount: 1,
          rows: [{ id: 1, code_hash: '$2b$10$hashedCode123' }],
        });
        mockBcrypt.compare.mockResolvedValueOnce(true);
        mockPool.query.mockResolvedValueOnce({ rowCount: 1 });
        mockPool.query.mockRejectedValueOnce(new Error('User not found'));

        await mfaVerify(mockReq, mockRes);

        expect(mockRes.status).toHaveBeenCalledWith(500);
      });
    });
  });
});
