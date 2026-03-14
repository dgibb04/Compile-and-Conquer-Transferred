import { pool } from '../../database/index.js';
import { encryptFile, hashFile, createEncryptedFilePackage, extractAndDecryptFile } from '../../utils/fileEncryption.js';

/**
 * @fileoverview File Service Module
 * Handles file storage, retrieval, encryption, versioning, and metadata management.
 *
 * Features:
 * - AES-256-GCM encryption for data at rest
 * - File versioning with full history
 * - Tag-based organization and search
 * - Group-based sharing and permissions
 * - Transaction-safe database operations
 * - Cryptographic file hashing for integrity
 *
 * Security:
 * - Files encrypted before storing in database
 * - Encryption key derived from fileId
 * - Hash computed for integrity verification
 * - Permission checks enforced at controller level
 *
 * @module files.service
 */

/**
 * Store a new file with encryption, versioning, and metadata.
 *
 * Creates file record, encrypts content, generates hash, adds tags,
 * and links to group if group visibility. Uses database transaction
 * for atomicity.
 *
 * Encryption Process:
 * 1. Create placeholder file record (empty data)
 * 2. Get assigned fileId from database
 * 3. Use fileId as key material for encryption
 * 4. Encrypt data with AES-256-GCM
 * 5. Update file record with encrypted data and IV/tag
 * 6. Create version record
 *
 * @async
 * @param {string} filename - Original filename with extension
 * @param {string} mime_type - MIME type (e.g., "application/pdf")
 * @param {Buffer} data - Raw file content (binary)
 * @param {number} ownerId - Database user ID of file owner
 * @param {string} [courseId=null] - Optional course identifier
 * @param {string} [projectId=null] - Optional project identifier
 * @param {string[]} [tags=[]] - Array of tags for organization
 * @param {string} [visibility='private'] - 'private' or 'group'
 * @param {number} [groupId=null] - Group ID if visibility is 'group'
 *
 * @returns {Promise<number>} File ID assigned by database
 * @throws {Error} If encryption fails, database error, or transaction fails
 *
 * @example
 * const fileId = await storeFile(
 *   'document.pdf',
 *   'application/pdf',
 *   fileBuffer,
 *   userId,
 *   'CS101',
 *   'project1',
 *   ['lecture', 'important'],
 *   'group',
 *   groupId
 * );
 * console.log(`File stored with ID: ${fileId}`);
 */
export async function storeFile(
  filename,
  mime_type,
  data,
  ownerId,
  courseId = null,
  projectId = null,
  tags = [],
  visibility = 'private',
  groupId = null
) {
  try {
    await pool.query("BEGIN");

    const placeholderQuery = `
      INSERT INTO files (
        filename, mime_type, data, owner_id, course_id, project_id, visibility, encrypted
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id
    `;

    const placeholderResult = await pool.query(placeholderQuery, [
      filename,
      mime_type,
      Buffer.alloc(0),
      ownerId,
      courseId,
      projectId,
      visibility,
      true,
    ]);

    const fileId = placeholderResult.rows[0].id;

    // Encrypt file using the real fileId as key material
    const encryptedPackage = createEncryptedFilePackage(data, fileId);
    const fileHash = hashFile(data);

    const updateQuery = `
      UPDATE files
      SET data = $1,
          encrypted = $2,
          encryption_algorithm = $3,
          encryption_iv = $4,
          encryption_tag = $5,
          file_hash = $6
      WHERE id = $7
    `;
    await pool.query(updateQuery, [
      encryptedPackage.encrypted_data,
      true,
      encryptedPackage.encryption_algorithm,
      encryptedPackage.encryption_iv,
      encryptedPackage.encryption_tag,
      fileHash,
      fileId,
    ]);

    // Add tags
    if (tags.length > 0) {
      const tagQuery = `INSERT INTO file_tags (file_id, tag) VALUES ($1, $2)`;
      for (const tag of tags) {
        await pool.query(tagQuery, [fileId, tag.toLowerCase()]);
      }
    }

    if (visibility === 'group' && groupId) {
      const groupFileQuery = `INSERT INTO group_files (group_id, file_id) VALUES ($1, $2)`;
      await pool.query(groupFileQuery, [groupId, fileId]);
    }

    // Create initial version record (also encrypted)
    const versionPackage = createEncryptedFilePackage(data, `${fileId}-v1`);
    const versionQuery = `
      INSERT INTO file_versions (
        file_id, version_number, data, created_by, change_notes,
        encrypted, encryption_algorithm, encryption_iv, encryption_tag, file_hash
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `;
    await pool.query(versionQuery, [
      fileId,
      1,
      versionPackage.encrypted_data,
      ownerId,
      'Initial upload',
      true,
      versionPackage.encryption_algorithm,
      versionPackage.encryption_iv,
      versionPackage.encryption_tag,
      fileHash,
    ]);

    await pool.query("COMMIT");
    return fileId;
  } catch (error) {
    await pool.query("ROLLBACK");
    console.error('storeFile error:', error);
    throw error;
  }
}

/**
 * Update an existing file with encryption
 */
export async function updateFile(fileId, ownerId, data, changeNotes = 'Updated') {
  try {
    // Check permissions
    const fileCheckQuery = `SELECT owner_id FROM files WHERE id = $1`;
    const fileCheckResult = await pool.query(fileCheckQuery, [fileId]);

    if (fileCheckResult.rows.length === 0) {
      throw new Error('File not found');
    }

    if (fileCheckResult.rows[0].owner_id !== ownerId) {
      throw new Error('Insufficient permissions');
    }

    // Encrypt updated file
    const encryptedPackage = createEncryptedFilePackage(data, fileId);
    const fileHash = hashFile(data);

    // Get current version number
    const versionQuery = `
      SELECT MAX(version_number) as latest_version
      FROM file_versions
      WHERE file_id = $1
    `;
    const versionResult = await pool.query(versionQuery, [fileId]);
    const nextVersion = (versionResult.rows[0]?.latest_version || 0) + 1;

    // Update file data with encryption
    const updateQuery = `
      UPDATE files
      SET data = $1, updated_at = NOW(),
          encrypted = $2, encryption_algorithm = $3,
          encryption_iv = $4, encryption_tag = $5, file_hash = $6
      WHERE id = $7
      RETURNING id
    `;
    await pool.query(updateQuery, [
      encryptedPackage.encrypted_data,
      true,
      encryptedPackage.encryption_algorithm,
      encryptedPackage.encryption_iv,
      encryptedPackage.encryption_tag,
      fileHash,
      fileId,
    ]);

    // Create new version record (encrypted)
    const versionPackage = createEncryptedFilePackage(data, `${fileId}-v${nextVersion}`);
    const createVersionQuery = `
      INSERT INTO file_versions (
        file_id, version_number, data, created_by, change_notes,
        encrypted, encryption_algorithm, encryption_iv, encryption_tag, file_hash
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `;
    await pool.query(createVersionQuery, [
      fileId,
      nextVersion,
      versionPackage.encrypted_data,
      ownerId,
      changeNotes,
      true,
      versionPackage.encryption_algorithm,
      versionPackage.encryption_iv,
      versionPackage.encryption_tag,
      fileHash,
    ]);

    return fileId;
  } catch (error) {
    console.error('updateFile error:', error);
    throw error;
  }
}

/**
 * Update an existing file without owner check (for group-admin overwrites)
 */
export async function updateFileForGroup(fileId, userId, data, changeNotes = 'Group overwrite') {
  try {
    // Encrypt updated file
    const encryptedPackage = createEncryptedFilePackage(data, fileId);
    const fileHash = hashFile(data);

    // Get current version number
    const versionQuery = `
      SELECT MAX(version_number) as latest_version
      FROM file_versions
      WHERE file_id = $1
    `;
    const versionResult = await pool.query(versionQuery, [fileId]);
    const nextVersion = (versionResult.rows[0]?.latest_version || 0) + 1;

    // Update file data with encryption
    const updateQuery = `
      UPDATE files
      SET data = $1, updated_at = NOW(),
          encrypted = $2, encryption_algorithm = $3,
          encryption_iv = $4, encryption_tag = $5, file_hash = $6
      WHERE id = $7
      RETURNING id
    `;
    await pool.query(updateQuery, [
      encryptedPackage.encrypted_data,
      true,
      encryptedPackage.encryption_algorithm,
      encryptedPackage.encryption_iv,
      encryptedPackage.encryption_tag,
      fileHash,
      fileId,
    ]);

    // Store new version
    const versionPackage = createEncryptedFilePackage(data, `${fileId}-v${nextVersion}`);
    const versionQueryInsert = `
      INSERT INTO file_versions (
        file_id, version_number, data, created_by, change_notes,
        encrypted, encryption_algorithm, encryption_iv, encryption_tag, file_hash
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `;
    await pool.query(versionQueryInsert, [
      fileId,
      nextVersion,
      versionPackage.encrypted_data,
      userId,
      changeNotes,
      true,
      versionPackage.encryption_algorithm,
      versionPackage.encryption_iv,
      versionPackage.encryption_tag,
      fileHash,
    ]);

    return fileId;
  } catch (error) {
    console.error('updateFileForGroup error:', error);
    throw error;
  }
}

/**
 * Get all files with optional filtering and pagination
 */
export async function getAllFiles(filters = {}, limit = 50, offset = 0) {
  try {
    let query = `
      SELECT f.id, f.filename, f.mime_type, f.owner_id, f.course_id, f.project_id,
             f.visibility, f.created_at, f.updated_at, u.full_name as owner_name,
             ARRAY_AGG(ft.tag) FILTER (WHERE ft.tag IS NOT NULL) as tags
      FROM files f
      LEFT JOIN file_tags ft ON f.id = ft.file_id
      LEFT JOIN users u ON f.owner_id = u.id
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 1;

    // Filter by course
    if (filters.course_id) {
      query += ` AND f.course_id ILIKE $${paramCount}`;
      params.push(`%${filters.course_id}%`);
      paramCount++;
    }

    // Filter by project
    if (filters.project_id) {
      query += ` AND f.project_id ILIKE $${paramCount}`;
      params.push(`%${filters.project_id}%`);
      paramCount++;
    }

    // Filter by tags
    if (filters.tags && filters.tags.length > 0) {
      query += ` AND ft.tag = ANY($${paramCount})`;
      params.push(filters.tags);
      paramCount++;
    }

    // Filter by owner
    if (filters.owner_id) {
      query += ` AND f.owner_id = $${paramCount}`;
      params.push(filters.owner_id);
      paramCount++;
    }

    // Filter by visibility
    if (filters.visibility) {
      query += ` AND f.visibility = $${paramCount}`;
      params.push(filters.visibility);
      paramCount++;
    }

    // Text search
    if (filters.search) {
      query += ` AND (f.filename ILIKE $${paramCount} OR ft.tag ILIKE $${paramCount})`;
      params.push(`%${filters.search}%`);
      paramCount++;
    }

    query += ` GROUP BY f.id, u.full_name`;
    query += ` ORDER BY f.updated_at DESC`;
    query += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('getAllFiles error:', error);
    throw error;
  }
}

/**
 * Get a single file by ID
 */
export async function getFileById(id) {
  try {
    const query = `
      SELECT f.id, f.filename, f.mime_type, f.data, f.owner_id, f.course_id,
             f.project_id, f.visibility, f.created_at, f.updated_at,
             f.encrypted, f.encryption_algorithm, f.encryption_iv, f.encryption_tag,
             u.full_name as owner_name,
             ARRAY_AGG(ft.tag) FILTER (WHERE ft.tag IS NOT NULL) as tags
      FROM files f
      LEFT JOIN file_tags ft ON f.id = ft.file_id
      LEFT JOIN users u ON f.owner_id = u.id
      WHERE f.id = $1
      GROUP BY f.id, u.full_name
    `;

    const result = await pool.query(query, [id]);
    const file = result.rows[0] || null;

    // Decrypt file if encrypted
    if (file && file.encrypted && file.encryption_iv && file.encryption_tag) {
      try {
        file.data = extractAndDecryptFile(file);
      } catch (decryptError) {
        console.error('Failed to decrypt file:', decryptError);
        if (process.env.ALLOW_LEGACY_FILE_DOWNLOADS === 'true') {
          console.warn('[files] Serving raw file data due to decryption failure.');
        } else {
          throw new Error('File decryption failed - possible corruption or unauthorized access');
        }
      }
    }

    return file;
  } catch (error) {
    console.error('getFileById error:', error);
    throw error;
  }
}

/**
 * Delete a file
 */
export async function deleteFile(fileId, userId) {
  try {
    const fileCheckQuery = `SELECT owner_id FROM files WHERE id = $1`;
    const fileCheckResult = await pool.query(fileCheckQuery, [fileId]);

    if (fileCheckResult.rows.length === 0) {
      throw new Error('File not found');
    }

    if (fileCheckResult.rows[0].owner_id !== userId) {
      throw new Error('Insufficient permissions');
    }

    const deleteQuery = `DELETE FROM files WHERE id = $1`;
    await pool.query(deleteQuery, [fileId]);

    return true;
  } catch (error) {
    console.error('deleteFile error:', error);
    throw error;
  }
}

/**
 * Get file version history
 */
export async function getFileVersions(fileId, limit = 20) {
  try {
    const query = `
      SELECT fv.id, fv.version_number, fv.created_at, fv.change_notes,
             u.full_name as created_by_name
      FROM file_versions fv
      LEFT JOIN users u ON fv.created_by = u.id
      WHERE fv.file_id = $1
      ORDER BY fv.version_number DESC
      LIMIT $2
    `;

    const result = await pool.query(query, [fileId, limit]);
    return result.rows;
  } catch (error) {
    console.error('getFileVersions error:', error);
    throw error;
  }
}

/**
 * Get specific file version
 */
export async function getFileVersion(fileId, versionNumber) {
  try {
    const query = `
      SELECT fv.id, fv.version_number, fv.data, fv.created_at, fv.change_notes
      FROM file_versions fv
      WHERE fv.file_id = $1 AND fv.version_number = $2
    `;

    const result = await pool.query(query, [fileId, versionNumber]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('getFileVersion error:', error);
    throw error;
  }
}

/**
 * Search files by multiple criteria
 */
export async function searchFiles(userId, searchTerm = '', filters = {}, limit = 50, offset = 0) {
  try {
    const accessScope = filters.scope || 'all';
    const groupAccessSubquery = `
      SELECT gf.file_id FROM group_files gf
      INNER JOIN group_members gm ON gf.group_id = gm.group_id
      WHERE gm.user_id = $1
    `;

    let query = `
      SELECT f.id, f.filename, f.mime_type, f.owner_id, f.course_id, f.project_id,
             f.visibility, f.created_at, f.updated_at, f.file_hash,
             u.full_name as owner_name, u.email as owner_email,
             g.id as group_id, g.name as group_name,
             ARRAY_AGG(DISTINCT ft.tag) FILTER (WHERE ft.tag IS NOT NULL) as tags,
             OCTET_LENGTH(f.data) as size_bytes
      FROM files f
      LEFT JOIN file_tags ft ON f.id = ft.file_id
      LEFT JOIN users u ON f.owner_id = u.id
      LEFT JOIN group_files gf ON f.id = gf.file_id
      LEFT JOIN groups g ON gf.group_id = g.id
      WHERE (
        f.visibility = 'public'
        OR f.owner_id = $1
        OR f.id IN (
          ${groupAccessSubquery}
        )
      )
    `;

    const params = [userId];
    let paramCount = 2;

    // Scope filter
    if (accessScope === 'mine') {
      query += ` AND f.owner_id = $1`;
    } else if (accessScope === 'shared') {
      query += ` AND f.owner_id <> $1 AND (f.visibility = 'public' OR f.id IN (${groupAccessSubquery}))`;
    }

    // Text search across filename, owner, group, tags
    if (searchTerm) {
      query += ` AND (
        f.filename ILIKE $${paramCount}
        OR u.full_name ILIKE $${paramCount}
        OR u.email ILIKE $${paramCount}
        OR g.name ILIKE $${paramCount}
        OR ft.tag ILIKE $${paramCount}
      )`;
      params.push(`%${searchTerm}%`);
      paramCount++;
    }

    // Filter by course
    if (filters.course_id) {
      query += ` AND f.course_id = $${paramCount}`;
      params.push(filters.course_id);
      paramCount++;
    }

    // Filter by project
    if (filters.project_id) {
      query += ` AND f.project_id = $${paramCount}`;
      params.push(filters.project_id);
      paramCount++;
    }

    // Filter by tags
    if (filters.tags && filters.tags.length > 0) {
      query += ` AND ft.tag = ANY($${paramCount})`;
      params.push(filters.tags);
      paramCount++;
    }

    // Filter by group name
    if (filters.group_name) {
      query += ` AND g.name ILIKE $${paramCount}`;
      params.push(`%${filters.group_name}%`);
      paramCount++;
    }

    // Filter by group id
    if (filters.group_id) {
      query += ` AND g.id = $${paramCount}`;
      params.push(filters.group_id);
      paramCount++;
    }

    // Filter by owner
    if (filters.owner) {
      query += ` AND (u.full_name ILIKE $${paramCount} OR u.email ILIKE $${paramCount})`;
      params.push(`%${filters.owner}%`);
      paramCount++;
    }

    // Filter by visibility
    if (filters.visibility) {
      query += ` AND f.visibility = $${paramCount}`;
      params.push(filters.visibility);
      paramCount++;
    }

    // Filter by mime type
    if (filters.mime_type) {
      query += ` AND f.mime_type ILIKE $${paramCount}`;
      params.push(`%${filters.mime_type}%`);
      paramCount++;
    }

    query += ` GROUP BY f.id, u.full_name, u.email, g.id, g.name`;
    query += ` ORDER BY f.updated_at DESC`;
    query += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('searchFiles error:', error);
    throw error;
  }
}

/**
 * Get user's files
 */
export async function getUserFiles(userId, limit = 50, offset = 0) {
  try {
    const query = `
      SELECT f.id, f.filename, f.mime_type, f.owner_id, f.course_id, f.project_id,
             f.visibility, f.created_at, f.updated_at,
             ARRAY_AGG(ft.tag) FILTER (WHERE ft.tag IS NOT NULL) as tags
      FROM files f
      LEFT JOIN file_tags ft ON f.id = ft.file_id
      WHERE f.owner_id = $1
      GROUP BY f.id
      ORDER BY f.updated_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [userId, limit, offset]);
    return result.rows;
  } catch (error) {
    console.error('getUserFiles error:', error);
    throw error;
  }
}

/**
 * Add tag to file
 */
export async function addTagToFile(fileId, userId, tag) {
  try {
    const fileCheckQuery = `SELECT owner_id FROM files WHERE id = $1`;
    const fileCheckResult = await pool.query(fileCheckQuery, [fileId]);

    if (fileCheckResult.rows.length === 0) {
      throw new Error('File not found');
    }

    if (fileCheckResult.rows[0].owner_id !== userId) {
      throw new Error('Insufficient permissions');
    }

    const query = `
      INSERT INTO file_tags (file_id, tag)
      VALUES ($1, $2)
      ON CONFLICT (file_id, tag) DO NOTHING
    `;

    await pool.query(query, [fileId, tag.toLowerCase()]);
    return true;
  } catch (error) {
    console.error('addTagToFile error:', error);
    throw error;
  }
}

/**
 * Remove tag from file
 */
export async function removeTagFromFile(fileId, userId, tag) {
  try {
    const fileCheckQuery = `SELECT owner_id FROM files WHERE id = $1`;
    const fileCheckResult = await pool.query(fileCheckQuery, [fileId]);

    if (fileCheckResult.rows.length === 0) {
      throw new Error('File not found');
    }

    if (fileCheckResult.rows[0].owner_id !== userId) {
      throw new Error('Insufficient permissions');
    }

    const query = `
      DELETE FROM file_tags
      WHERE file_id = $1 AND tag = $2
    `;

    await pool.query(query, [fileId, tag.toLowerCase()]);
    return true;
  } catch (error) {
    console.error('removeTagFromFile error:', error);
    throw error;
  }
}

/**
 * Update file metadata (tags, course, project)
 */
export async function updateFileMetadata(fileId, userId, metadata = {}) {
  const { tags, courseId, projectId } = metadata;

  try {
    await pool.query("BEGIN");

    const checkResult = await pool.query(
      "SELECT id, owner_id FROM files WHERE id = $1",
      [fileId]
    );
    const file = checkResult.rows[0];

    if (!file) {
      throw new Error("File not found");
    }
    if (file.owner_id !== userId) {
      throw new Error("Insufficient permissions");
    }

    const updates = [];
    const params = [];
    let paramCount = 1;

    if (courseId !== undefined) {
      updates.push(`course_id = $${paramCount++}`);
      params.push(courseId || null);
    }

    if (projectId !== undefined) {
      updates.push(`project_id = $${paramCount++}`);
      params.push(projectId || null);
    }

    if (updates.length > 0) {
      updates.push("updated_at = NOW()");
      params.push(fileId);
      await pool.query(
        `UPDATE files SET ${updates.join(", ")} WHERE id = $${paramCount}`,
        params
      );
    }

    if (Array.isArray(tags)) {
      await pool.query("DELETE FROM file_tags WHERE file_id = $1", [fileId]);
      for (const rawTag of tags) {
        const tag = String(rawTag || "").trim().toLowerCase();
        if (!tag) continue;
        await pool.query(
          `INSERT INTO file_tags (file_id, tag) VALUES ($1, $2)
           ON CONFLICT (file_id, tag) DO NOTHING`,
          [fileId, tag]
        );
      }
    }

    const result = await pool.query(
      `
        SELECT f.id, f.filename, f.mime_type, f.owner_id, f.course_id, f.project_id,
               f.visibility, f.created_at, f.updated_at, f.file_hash,
               ARRAY_AGG(ft.tag) FILTER (WHERE ft.tag IS NOT NULL) as tags
        FROM files f
        LEFT JOIN file_tags ft ON f.id = ft.file_id
        WHERE f.id = $1
        GROUP BY f.id
      `,
      [fileId]
    );

    await pool.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await pool.query("ROLLBACK");
    console.error("updateFileMetadata error:", error);
    throw error;
  }
}
