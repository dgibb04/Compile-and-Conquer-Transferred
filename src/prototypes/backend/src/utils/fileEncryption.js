/**
 * File Encryption & Decryption Service
 * Implements AES-256-GCM encryption for files at rest in database
 * Each file encrypted with unique key derived from file ID + master key
 */

import crypto from 'crypto';

// Master encryption key - should be in .env for production
// Example: 64-character hex string for 256-bit key
const MASTER_KEY = process.env.FILE_ENCRYPTION_KEY || 'must_be_32_bytes_or_longer_for_production_use_only';

/**
 * Validate master key length
 */
function validateMasterKey() {
  if (!MASTER_KEY || MASTER_KEY.length < 32) {
    throw new Error(
      'FILE_ENCRYPTION_KEY must be at least 32 characters. ' +
      'Generate with: node -e "console.log(crypto.randomBytes(32).toString(\'hex\'))"'
    );
  }
}

/**
 * Derive a unique encryption key for a file
 * Uses file ID + master key for key derivation via HKDF
 */
function deriveFileKey(fileId) {
  validateMasterKey();

  // Always derive a consistent 32-byte Buffer from the master key
  const keyBuffer = MASTER_KEY.length === 64
    ? Buffer.from(MASTER_KEY, 'hex')          // 64-char hex → 32 bytes
    : crypto.createHash('sha256').update(MASTER_KEY).digest(); // fallback

  // Derive file-specific key via HKDF (Node 15.0+)
  return crypto.hkdfSync(
    'sha256',
    keyBuffer,
    Buffer.alloc(32, 0),          // fixed salt (zero buffer)
    Buffer.from(`file:${fileId}`), // info/context string
    32                             // output key length (32 bytes = AES-256)
  );
}

/**
 * Encrypt file data
 * Returns object with encrypted data, IV, and auth tag
 */
export function encryptFile(fileBuffer, fileId) {
  try {
    validateMasterKey();
    
    const key = deriveFileKey(fileId);
    
    // Generate random initialization vector (IV)
    const iv = crypto.randomBytes(16);
    
    // Create cipher
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    
    // Encrypt file
    let encrypted = cipher.update(fileBuffer);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    
    // Get authentication tag (prevents tampering)
    const authTag = cipher.getAuthTag();
    
    // Return encrypted data with metadata needed for decryption
    return {
      encrypted,
      iv,
      authTag,
      algorithm: 'aes-256-gcm',
    };
  } catch (error) {
    console.error('File encryption error:', error);
    throw new Error(`Failed to encrypt file: ${error.message}`);
  }
}

/**
 * Decrypt file data
 * Requires IV and auth tag from encryption
 */
export function decryptFile(encryptedBuffer, fileId, iv, authTag) {
  try {
    validateMasterKey();
    
    const key = deriveFileKey(fileId);
    
    // Create decipher
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    
    // Set auth tag for verification
    decipher.setAuthTag(authTag);
    
    // Decrypt file
    let decrypted = decipher.update(encryptedBuffer);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    
    return decrypted;
  } catch (error) {
    console.error('File decryption error:', error);
    throw new Error(`Failed to decrypt file (possible tampering or wrong key): ${error.message}`);
  }
}

/**
 * Create a wrapper object for storing encrypted file in database
 */
export function createEncryptedFilePackage(fileBuffer, fileId) {
  const encryption = encryptFile(fileBuffer, fileId);
  
  return {
    // Store encrypted data as BYTEA
    encrypted_data: encryption.encrypted,
    
    // Store IV and auth tag for decryption (not secrets, can be stored plaintext)
    encryption_iv: encryption.iv.toString('hex'),
    encryption_tag: encryption.authTag.toString('hex'),
    encryption_algorithm: encryption.algorithm,
    encrypted_at: new Date(),
  };
}

/**
 * Extract and decrypt file from database record
 */
export function extractAndDecryptFile(dbRecord) {
  const encryptedPayload = dbRecord.encrypted_data || dbRecord.data;
  if (!encryptedPayload || !dbRecord.encryption_iv || !dbRecord.encryption_tag) {
    throw new Error('Missing encryption metadata in file record');
  }

  const iv = Buffer.from(dbRecord.encryption_iv, 'hex');
  const authTag = Buffer.from(dbRecord.encryption_tag, 'hex');

  try {
    return decryptFile(encryptedPayload, dbRecord.id, iv, authTag);
  } catch (error) {
    if (dbRecord.filename) {
      return decryptFile(encryptedPayload, dbRecord.filename, iv, authTag);
    }
    throw error;
  }
}

/**
 * Hash file for integrity verification
 * Store hash alongside encrypted data to detect corruption
 */
export function hashFile(fileBuffer) {
  return crypto
    .createHash('sha256')
    .update(fileBuffer)
    .digest('hex');
}

/**
 * Verify file integrity by comparing hash
 */
export function verifyFileIntegrity(fileBuffer, expectedHash) {
  const actualHash = hashFile(fileBuffer);
  return actualHash === expectedHash;
}

/**
 * Generate secure file access token
 * Token is time-limited and can be used for direct downloads without auth
 */
export function generateFileAccessToken(fileId, userId, expiresIn = 3600) {
  const payload = {
    fileId,
    userId,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + expiresIn,
  };
  
  const signature = crypto
    .createHmac('sha256', MASTER_KEY)
    .update(JSON.stringify(payload))
    .digest('hex');
  
  return Buffer.from(JSON.stringify(payload)).toString('base64') + '.' + signature;
}

/**
 * Verify and parse file access token
 */
export function verifyFileAccessToken(token) {
  try {
    const [payloadB64, signature] = token.split('.');
    
    if (!payloadB64 || !signature) {
      throw new Error('Invalid token format');
    }
    
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64').toString());
    
    // Check expiration
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      throw new Error('Token expired');
    }
    
    // Verify signature
    const expectedSignature = crypto
      .createHmac('sha256', MASTER_KEY)
      .update(JSON.stringify(payload))
      .digest('hex');
    
    if (signature !== expectedSignature) {
      throw new Error('Invalid token signature');
    }
    
    return payload;
  } catch (error) {
    console.error('Token verification error:', error);
    throw new Error(`Token verification failed: ${error.message}`);
  }
}
