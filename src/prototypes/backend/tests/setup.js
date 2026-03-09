/**
 * Test Setup & Global Mocks
 * Provides common mock configuration for all tests
 */

import { jest } from '@jest/globals';
import { EventEmitter } from 'events';

// Set test environment
process.env.NODE_ENV = 'test';
process.env.MFA_TOKEN_SECRET = 'test-mfa-secret-key';
process.env.DATABASE_URL = 'postgres://localhost/test';
process.env.RESEND_API_KEY = 'test-resend-key';

/**
 * Mock PostgreSQL Pool (for auth/session tests)
 * Default mock returns empty result set
 */
export const mockPool = {
  query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
  connect: jest.fn(),
  end: jest.fn(),
};

/**
 * Mock Bcrypt
 */
export const mockBcrypt = {
  hash: jest.fn().mockImplementation(async (password, rounds) => {
    return `$2b$${String(rounds).padStart(2, '0')}$hashed_${password}`;
  }),
  compare: jest.fn().mockImplementation(async (password, hash) => {
    return hash.includes(password);
  }),
  genSalt: jest.fn().mockImplementation(async (rounds = 10) => {
    return `$2b$${String(rounds).padStart(2, '0')}$salt`;
  }),
};

/**
 * Mock JWT
 */
export const mockJwt = {
  sign: jest.fn().mockImplementation((payload, secret, options) => {
    const tokenPayload = JSON.stringify(payload);
    const expiresIn = options?.expiresIn || '24h';
    return `eyJhbGc.${Buffer.from(tokenPayload).toString('base64')}.${expiresIn}`;
  }),
  verify: jest.fn().mockImplementation((token, secret) => {
    if (!token || token === 'invalid-token') {
      throw new Error('Invalid token');
    }
    if (token === 'expired-token') {
      throw new Error('jwt expired');
    }
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Malformed token');
    }
    return JSON.parse(Buffer.from(parts[1], 'base64').toString());
  }),
  decode: jest.fn().mockImplementation((token) => {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    return JSON.parse(Buffer.from(parts[1], 'base64').toString());
  }),
};

/**
 * Mock Email Service
 */
export const mockSendMfaEmail = jest.fn().mockResolvedValue({ sent: true });

/**
 * Mock Redis Client
 */
export const mockRedis = {
  get: jest.fn().mockResolvedValue(null),
  setEx: jest.fn().mockResolvedValue('OK'),
  del: jest.fn().mockResolvedValue(1),
};

/**
 * Mock Session Store for testing
 */
class MockSessionStore extends EventEmitter {
  constructor() {
    super();
    // Store sessions in memory for testing
    this.sessions = {
      'test-session': {
        id: 'test-session',
        user: { id: 1, email: 'test@example.com', role: 'student' },
        cookie: { originalMaxAge: null, expires: null, httpOnly: true, path: '/' },
      },
    };

    this.get = jest.fn((sessionId, callback) => {
      const session = this.sessions[sessionId];
      callback(null, session || null);
    });

    this.set = jest.fn((sessionId, session, callback) => {
      this.sessions[sessionId] = session;
      callback(null);
    });

    this.destroy = jest.fn((sessionId, callback) => {
      delete this.sessions[sessionId];
      callback(null);
    });
  }
}

export const mockSessionStore = new MockSessionStore();

/**
 * Setup unstable module mocks for ES modules
 */
jest.unstable_mockModule('bcrypt', () => ({ default: mockBcrypt }));

jest.unstable_mockModule('jsonwebtoken', () => ({ default: mockJwt }));

jest.unstable_mockModule('../src/database/index.js', () => ({
  pool: mockPool,
}));

jest.unstable_mockModule('../src/config/mailer.js', () => ({
  sendMfaEmail: mockSendMfaEmail,
}));

jest.unstable_mockModule('../src/config/redis.js', () => ({
  default: mockRedis,
}));

/**
 * Reset all mocks
 */
export const resetAllMocks = () => {
  jest.clearAllMocks();
  // Re-setup mockPool default response after clear
  mockPool.query.mockResolvedValue({ rows: [], rowCount: 0 });
  // Re-setup bcrypt mocks after clear
  mockBcrypt.hash.mockImplementation(async (password, rounds) => {
    return `$2b$${String(rounds).padStart(2, '0')}$hashed_${password}`;
  });
  mockBcrypt.compare.mockImplementation(async (password, hash) => {
    return hash.includes(password);
  });
  // Re-setup redis mocks after clear
  mockRedis.get.mockResolvedValue(null);
  mockRedis.setEx.mockResolvedValue('OK');
  mockRedis.del.mockResolvedValue(1);
  // Re-setup jwt mocks after clear
  mockJwt.sign.mockImplementation((payload, secret, options) => {
    const tokenPayload = JSON.stringify(payload);
    const expiresIn = options?.expiresIn || '24h';
    return `eyJhbGc.${Buffer.from(tokenPayload).toString('base64')}.${expiresIn}`;
  });
  mockJwt.verify.mockImplementation((token, secret) => {
    if (!token || token === 'invalid-token') {
      throw new Error('Invalid token');
    }
    if (token === 'expired-token') {
      throw new Error('jwt expired');
    }
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Malformed token');
    }
    return JSON.parse(Buffer.from(parts[1], 'base64').toString());
  });
};

/**
 * Valid test data
 */
export const testData = {
  validUser: {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'SecurePass123!@#',
  },
  validUserAlt: {
    name: 'Jane Smith',
    email: 'jane.smith@example.co.uk',
    password: 'ValidPassword456$%^',
  },
  validMfaCode: '123456',
  validRegisterToken: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
  validUserId: 1,
};

/**
 * Helper: Create mock user DB row
 */
export const createMockUserRow = (overrides = {}) => ({
  id: 1,
  full_name: 'John Doe',
  email: 'john@example.com',
  password_hash: '$2b$12$hashedPassword123',
  role: 'user',
  mfa_enabled: false,
  created_at: new Date(),
  ...overrides,
});

/**
 * Helper: Create mock MFA code DB row
 */
export const createMockMfaCodeRow = (overrides = {}) => ({
  id: 1,
  user_id: 1,
  code_hash: '$2b$10$hashedCode123',
  purpose: 'login',
  created_at: new Date(),
  expires_at: new Date(Date.now() + 5 * 60 * 1000),
  consumed: false,
  ...overrides,
});

/**
 * Helper: Setup successful registration mocks
 */
export const setupSuccessfulRegistrationMocks = () => {
  mockPool.query.mockResolvedValueOnce({ rowCount: 0 });
  mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
  mockBcrypt.hash.mockResolvedValueOnce('$2b$12$hashed_SecurePass123!@#');
};

/**
 * Helper: Setup successful login mocks (no MFA)
 */
export const setupSuccessfulLoginNoMfaMocks = () => {
  mockPool.query.mockResolvedValueOnce({
    rowCount: 1,
    rows: [createMockUserRow({ mfa_enabled: false })],
  });
};

/**
 * Helper: Setup successful login mocks (with MFA)
 */
export const setupSuccessfulLoginWithMfaMocks = () => {
  mockPool.query.mockResolvedValueOnce({
    rowCount: 1,
    rows: [createMockUserRow({ mfa_enabled: true })],
  });
  mockPool.query.mockResolvedValueOnce({ rowCount: 1 });
  mockSendMfaEmail.mockResolvedValueOnce({ sent: true });
};

/**
 * Helper: Setup successful MFA verification mocks
 */
export const setupSuccessfulMfaVerifyMocks = () => {
  mockPool.query.mockResolvedValueOnce({
    rowCount: 1,
    rows: [createMockMfaCodeRow()],
  });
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
};

export default {
  mockPool,
  mockBcrypt,
  mockJwt,
  mockSendMfaEmail,
  mockRedis,
  resetAllMocks,
  testData,
  createMockUserRow,
  createMockMfaCodeRow,
  setupSuccessfulRegistrationMocks,
  setupSuccessfulLoginNoMfaMocks,
  setupSuccessfulLoginWithMfaMocks,
  setupSuccessfulMfaVerifyMocks,
};
