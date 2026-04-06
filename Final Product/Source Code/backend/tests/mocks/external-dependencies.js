/**
 * External Dependency Mocks
 *
 * Comprehensive mocking for all external dependencies:
 * - PostgreSQL (pg)
 * - Bcrypt
 * - JWT (jsonwebtoken)
 * - Crypto
 * - Email services (Nodemailer + Resend)
 * - Express Session
 * - File system operations
 * - HTTP clients (Axios)
 */

import { jest } from '@jest/globals';

// ============================================================
// POSTGRESQL MOCKING
// ============================================================

export const createMockPool = () => ({
  query: jest.fn(),
  connect: jest.fn(),
  end: jest.fn(),
  release: jest.fn(),
  on: jest.fn(), // For event listeners
});

export const createMockClient = () => ({
  query: jest.fn(),
  release: jest.fn(),
  on: jest.fn(),
});

/**
 * Mock pool query with realistic behavior
 */
export const setupPoolQueryMock = (pool, scenarios) => {
  const queue = [...scenarios];

  pool.query.mockImplementation(async (query, params) => {
    const scenario = queue.shift();

    if (!scenario) {
      throw new Error('No more mock scenarios configured');
    }

    if (scenario.error) {
      throw scenario.error;
    }

    return {
      rows: scenario.rows || [],
      rowCount: scenario.rowCount !== undefined ? scenario.rowCount : scenario.rows?.length || 0,
      command: scenario.command || 'SELECT',
    };
  });
};

/**
 * Mock transaction behavior
 */
export const setupTransactionMock = (pool) => {
  pool.query.mockImplementation(async (query) => {
    if (query.includes('BEGIN')) {
      return { command: 'BEGIN' };
    }
    if (query.includes('COMMIT')) {
      return { command: 'COMMIT' };
    }
    if (query.includes('ROLLBACK')) {
      return { command: 'ROLLBACK' };
    }
    return { rows: [], rowCount: 0 };
  });
};

// ============================================================
// BCRYPT MOCKING
// ============================================================

export const createMockBcrypt = () => ({
  hash: jest.fn(),
  compare: jest.fn(),
  genSalt: jest.fn(),
  getRounds: jest.fn(),
});

/**
 * Setup bcrypt with realistic behavior
 */
export const setupBcryptMocks = (bcrypt) => {
  // Hash: return predictable hashed value
  bcrypt.hash.mockImplementation(async (password, rounds) => {
    return `$2b$${String(rounds).padStart(2, '0')}$hashed_${password}`;
  });

  // Compare: check if passwords match
  bcrypt.compare.mockImplementation(async (password, hash) => {
    return hash.includes(password);
  });

  // GenSalt: return salt
  bcrypt.genSalt.mockImplementation(async (rounds = 10) => {
    return `$2b$${String(rounds).padStart(2, '0')}$salt`;
  });

  // GetRounds: return rounds from hash
  bcrypt.getRounds.mockImplementation((hash) => {
    const match = hash.match(/\$2b\$(\d+)\$/);
    return match ? parseInt(match[1]) : 10;
  });
};

/**
 * Setup bcrypt to fail on specific password
 */
export const setupBcryptFailure = (bcrypt, failPassword = null) => {
  bcrypt.compare.mockImplementation(async (password, hash) => {
    if (failPassword && password === failPassword) {
      return false;
    }
    return hash.includes(password);
  });
};

// ============================================================
// JWT MOCKING
// ============================================================

export const createMockJWT = () => ({
  sign: jest.fn(),
  verify: jest.fn(),
  decode: jest.fn(),
});

/**
 * Setup JWT with realistic behavior
 */
export const setupJWTMocks = (jwt, secret = 'test-secret') => {
  // Sign: create token
  jwt.sign.mockImplementation((payload, secret, options) => {
    const tokenPayload = JSON.stringify(payload);
    const expiresIn = options?.expiresIn || '24h';
    return `eyJhbGc.${Buffer.from(tokenPayload).toString('base64')}.${expiresIn}`;
  });

  // Verify: validate token
  jwt.verify.mockImplementation((token, secret) => {
    if (!token || token === 'invalid-token') {
      throw new Error('Invalid token');
    }
    if (token === 'expired-token') {
      throw new Error('Token expired');
    }
    // Extract payload from token
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Malformed token');
    }
    try {
      return JSON.parse(Buffer.from(parts[1], 'base64').toString());
    } catch (e) {
      throw new Error('Invalid token format');
    }
  });

  // Decode: decode without verification
  jwt.decode.mockImplementation((token) => {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    return JSON.parse(Buffer.from(parts[1], 'base64').toString());
  });
};

/**
 * Setup JWT to expire on verify
 */
export const setupJWTExpired = (jwt) => {
  jwt.verify.mockImplementation((token) => {
    throw new Error('jwt expired');
  });
};

// ============================================================
// CRYPTO MOCKING
// ============================================================

export const createMockCrypto = () => ({
  randomUUID: jest.fn(),
  randomBytes: jest.fn(),
  createCipheriv: jest.fn(),
  createDecipheriv: jest.fn(),
  createHash: jest.fn(),
  createHmac: jest.fn(),
  generateKeyPairSync: jest.fn(),
  scryptSync: jest.fn(),
});

/**
 * Setup crypto with realistic behavior
 */
export const setupCryptoMocks = (crypto) => {
  // randomUUID: generate UUID
  crypto.randomUUID.mockImplementation(() => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  });

  // randomBytes: generate random buffer
  crypto.randomBytes.mockImplementation((size) => {
    return Buffer.alloc(size, 'random-bytes');
  });

  // createHash: create hash object
  crypto.createHash.mockImplementation((algorithm) => ({
    update: jest.fn().mockReturnThis(),
    digest: jest.fn((encoding = 'hex') => {
      return 'mocked-' + algorithm + '-hash';
    }),
  }));

  // createHmac: create HMAC object
  crypto.createHmac.mockImplementation((algorithm, key) => ({
    update: jest.fn().mockReturnThis(),
    digest: jest.fn((encoding = 'hex') => {
      return 'mocked-' + algorithm + '-hmac';
    }),
  }));

  // createCipheriv: create cipher
  crypto.createCipheriv.mockImplementation((algorithm, key, iv) => ({
    update: jest.fn((data) => Buffer.from('encrypted-' + data)),
    final: jest.fn(() => Buffer.from('final')),
    getAuthTag: jest.fn(() => Buffer.from('auth-tag')),
  }));

  // createDecipheriv: create decipher
  crypto.createDecipheriv.mockImplementation((algorithm, key, iv) => ({
    update: jest.fn((data) => Buffer.from('decrypted-data')),
    final: jest.fn(() => Buffer.from('final')),
    setAuthTag: jest.fn().mockReturnThis(),
  }));

  // scryptSync: key derivation
  crypto.scryptSync.mockImplementation((password, salt, keylen) => {
    return Buffer.alloc(keylen, 'derived-key');
  });
};

// ============================================================
// EMAIL SERVICE MOCKING
// ============================================================

export const createMockNodemailer = () => ({
  createTransport: jest.fn(),
});

export const createMockTransporter = () => ({
  sendMail: jest.fn(),
  verify: jest.fn(),
  close: jest.fn(),
});

export const createMockResend = () => ({
  emails: {
    send: jest.fn(),
    get: jest.fn(),
  },
});

/**
 * Setup Nodemailer mocks
 */
export const setupNodemailerMocks = (nodemailer) => {
  const mockTransporter = createMockTransporter();

  nodemailer.createTransport.mockReturnValue(mockTransporter);

  // Mock successful send
  mockTransporter.sendMail.mockImplementation(async (mailOptions) => {
    return {
      response: '250 Message accepted',
      messageId: '<mock-message-id@localhost>',
      accepted: [mailOptions.to],
      rejected: [],
      pending: [],
    };
  });

  // Mock verify
  mockTransporter.verify.mockImplementation(async () => {
    return true;
  });

  return mockTransporter;
};

/**
 * Setup Nodemailer to fail
 */
export const setupNodemailerFailure = (nodemailer, error = 'SMTP connection failed') => {
  const mockTransporter = createMockTransporter();
  nodemailer.createTransport.mockReturnValue(mockTransporter);
  mockTransporter.sendMail.mockRejectedValue(new Error(error));
  mockTransporter.verify.mockResolvedValue(false);
};

/**
 * Setup Resend mocks
 */
export const setupResendMocks = (resend) => {
  // Setup send implementation
  if (!resend.emails) {
    resend.emails = {
      send: jest.fn(),
      get: jest.fn(),
    };
  }

  resend.emails.send.mockImplementation(async (emailData) => {
    return {
      data: { id: 'mock-email-id-' + Date.now() },
      error: null,
    };
  });

  resend.emails.get.mockImplementation(async (emailId) => {
    return {
      data: {
        id: emailId,
        to: 'test@example.com',
        status: 'sent',
        created_at: new Date().toISOString(),
      },
      error: null,
    };
  });

  return resend;
};

/**
 * Setup Resend to fail
 */
export const setupResendFailure = (mockResend, error = 'Invalid API key') => {
  mockResend.emails.send.mockResolvedValue({
    data: null,
    error: { message: error },
  });
};

// ============================================================
// FILE SYSTEM MOCKING
// ============================================================

export const createMockFS = () => ({
  readFile: jest.fn(),
  writeFile: jest.fn(),
  unlink: jest.fn(),
  mkdir: jest.fn(),
  rmdir: jest.fn(),
  stat: jest.fn(),
  exists: jest.fn(),
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn(),
    unlink: jest.fn(),
  },
});

/**
 * Setup file system mocks
 */
export const setupFSMocks = (fs) => {
  // readFile: read file contents
  fs.readFile.mockImplementation((path, encoding, callback) => {
    callback(null, 'mock-file-contents');
  });

  fs.promises.readFile.mockImplementation(async (path, encoding) => {
    return Buffer.from('mock-file-contents');
  });

  // writeFile: write file
  fs.writeFile.mockImplementation((path, data, callback) => {
    callback(null);
  });

  fs.promises.writeFile.mockImplementation(async (path, data) => {
    return undefined;
  });

  // unlink: delete file
  fs.unlink.mockImplementation((path, callback) => {
    callback(null);
  });

  fs.promises.unlink.mockImplementation(async (path) => {
    return undefined;
  });

  // stat: get file stats
  fs.stat.mockImplementation((path, callback) => {
    callback(null, {
      size: 1024,
      isFile: () => true,
      isDirectory: () => false,
      mtime: new Date(),
    });
  });

  // mkdir: create directory
  fs.mkdir.mockImplementation((path, callback) => {
    callback(null);
  });

  // exists: check file existence
  fs.exists.mockImplementation((path, callback) => {
    callback(true);
  });
};

// ============================================================
// SESSION STORAGE MOCKING
// ============================================================

export const createMockSessionStore = () => ({
  get: jest.fn(),
  set: jest.fn(),
  destroy: jest.fn(),
  clear: jest.fn(),
  length: jest.fn(),
  all: jest.fn(),
});

/**
 * Setup session store mocks
 */
export const setupSessionStoreMocks = (store) => {
  const sessions = new Map();

  store.get.mockImplementation((sessionId, callback) => {
    const session = sessions.get(sessionId);
    callback(null, session || null);
  });

  store.set.mockImplementation((sessionId, session, callback) => {
    sessions.set(sessionId, session);
    callback(null);
  });

  store.destroy.mockImplementation((sessionId, callback) => {
    sessions.delete(sessionId);
    callback(null);
  });

  store.clear.mockImplementation((callback) => {
    sessions.clear();
    callback(null);
  });

  store.length.mockImplementation((callback) => {
    callback(null, sessions.size);
  });

  store.all.mockImplementation((callback) => {
    callback(null, Array.from(sessions.values()));
  });

  return sessions;
};

// ============================================================
// HTTP CLIENT MOCKING
// ============================================================

export const createMockAxios = () => ({
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
  patch: jest.fn(),
  request: jest.fn(),
  create: jest.fn(),
});

/**
 * Setup axios mocks
 */
export const setupAxiosMocks = (axios) => {
  const mockResponse = {
    status: 200,
    data: { success: true },
    headers: {},
  };

  axios.get.mockResolvedValue(mockResponse);
  axios.post.mockResolvedValue(mockResponse);
  axios.put.mockResolvedValue(mockResponse);
  axios.delete.mockResolvedValue(mockResponse);
  axios.patch.mockResolvedValue(mockResponse);
  axios.request.mockResolvedValue(mockResponse);

  axios.create.mockReturnValue({
    get: jest.fn().mockResolvedValue(mockResponse),
    post: jest.fn().mockResolvedValue(mockResponse),
    put: jest.fn().mockResolvedValue(mockResponse),
    delete: jest.fn().mockResolvedValue(mockResponse),
    patch: jest.fn().mockResolvedValue(mockResponse),
  });
};

/**
 * Setup axios to fail
 */
export const setupAxiosFailure = (axios, statusCode = 500, message = 'Internal Server Error') => {
  const error = new Error(message);
  error.response = {
    status: statusCode,
    data: { error: message },
  };
  axios.get.mockRejectedValue(error);
  axios.post.mockRejectedValue(error);
  axios.put.mockRejectedValue(error);
  axios.delete.mockRejectedValue(error);
  axios.request.mockRejectedValue(error);
};

// ============================================================
// COMPOSITE SETUP
// ============================================================

/**
 * Setup all mocks with default behavior
 */
export const setupAllMocks = () => {
  const mocks = {
    pool: createMockPool(),
    bcrypt: createMockBcrypt(),
    jwt: createMockJWT(),
    crypto: createMockCrypto(),
    nodemailer: createMockNodemailer(),
    resend: createMockResend(),
    fs: createMockFS(),
    sessionStore: createMockSessionStore(),
    axios: createMockAxios(),
  };

  setupBcryptMocks(mocks.bcrypt);
  setupJWTMocks(mocks.jwt);
  setupCryptoMocks(mocks.crypto);
  setupNodemailerMocks(mocks.nodemailer);
  setupResendMocks(mocks.resend);
  setupFSMocks(mocks.fs);
  setupSessionStoreMocks(mocks.sessionStore);
  setupAxiosMocks(mocks.axios);

  return mocks;
};

/**
 * Reset all mocks
 */
export const resetAllExternalMocks = (mocks) => {
  Object.values(mocks).forEach((mock) => {
    if (typeof mock === 'object' && mock !== null) {
      Object.values(mock).forEach((method) => {
        if (typeof method === 'function' && method.mockClear) {
          method.mockClear();
        }
      });
    }
  });
};
