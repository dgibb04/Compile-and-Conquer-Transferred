import { pool } from '../../database/index.js';
import { resolveGroupPermission } from '../groups/groupPermissions.js';
import {
  storeFile,
  getAllFiles,
  getFileById,
  deleteFile,
  updateFile,
  updateFileForGroup,
  searchFiles,
  getUserFiles,
  getFileVersions,
  getFileVersion,
  addTagToFile,
  removeTagFromFile,
  updateFileMetadata,
} from "./files.service.js";

/**
 * Handle file upload with metadata
 */
export async function uploadFileController(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const { originalname, mimetype, buffer } = req.file;
    const {
      courseId,
      projectId,
      tags = [],
      visibility = 'private',
      groupId = null,
      overwrite = 'false',
    } = req.body;
    const userId = req.session?.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (visibility === 'group') {
      if (!groupId) {
        return res.status(400).json({ error: 'groupId is required for group visibility' });
      }
      const uploadPermission = await resolveGroupPermission({
        groupId,
        userId,
        permission: "can_upload",
      });
      if (!uploadPermission.allowed) {
        return res.status(403).json({ error: 'Insufficient permissions to upload files to this group.' });
      }
    }

    const tagArray = Array.isArray(tags) ? tags : (tags ? tags.split(',') : []);

    if (visibility === 'group') {
      const existing = await pool.query(
        `
          SELECT f.id
          FROM files f
          JOIN group_files gf ON gf.file_id = f.id
          WHERE gf.group_id = $1 AND LOWER(f.filename) = LOWER($2)
          LIMIT 1
        `,
        [groupId, originalname]
      );

      if (existing.rowCount > 0) {
        const allowOverwrite = overwrite === 'true' || overwrite === true;
        if (!allowOverwrite) {
          return res.status(409).json({ error: 'A file with this name already exists in the group.' });
        }

        const overwritePermission = await resolveGroupPermission({
          groupId,
          userId,
          fileId: existing.rows[0].id,
          permission: "can_overwrite",
        });
        if (!overwritePermission.allowed) {
          return res.status(403).json({ error: 'Insufficient permissions to overwrite this file.' });
        }

        const fileId = existing.rows[0].id;
        await updateFileForGroup(fileId, userId, buffer, 'Group overwrite');
        return res.json({ success: true, fileId, overwritten: true });
      }
    }

    const id = await storeFile(
      originalname,
      mimetype,
      buffer,
      userId,
      courseId || null,
      projectId || null,
      tagArray,
      visibility,
      groupId
    );

    return res.json({ success: true, fileId: id });
  } catch (error) {
    console.error("Upload Error:", error);
    return res.status(500).json({ error: "Failed to upload file" });
  }
}

/**
 * List all files with filtering
 */
export async function listFilesController(req, res) {
  try {
    const { course_id, project_id, tags, search, limit = 50, offset = 0 } = req.query;
    
    const filters = {
      course_id: course_id || null,
      project_id: project_id || null,
      tags: tags ? (Array.isArray(tags) ? tags : tags.split(',')) : [],
      search: search || null,
    };

    const files = await getAllFiles(filters, parseInt(limit), parseInt(offset));
    return res.json({ files, count: files.length });
  } catch (error) {
    console.error("List Files Error:", error);
    return res.status(500).json({ error: "Failed to fetch files" });
  }
}

/**
 * Download a file
 */
export async function downloadFileController(req, res) {
  try {
    const id = req.params.id;
    const userId = req.session?.user?.id;
    const file = await getFileById(id);

    if (!file) {
      return res.status(404).json({ error: "File not found" });
    }

    if (file.visibility === "group") {
      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }
      const groupRes = await pool.query(
        "SELECT group_id FROM group_files WHERE file_id = $1",
        [id]
      );
      const groupId = groupRes.rows[0]?.group_id;
      if (!groupId) {
        return res.status(404).json({ error: "Group association not found" });
      }
      const viewPermission = await resolveGroupPermission({
        groupId,
        userId,
        fileId: id,
        permission: "can_view",
      });
      if (!viewPermission.allowed) {
        return res.status(403).json({ error: "Insufficient permissions to view this file." });
      }
    }

    res.setHeader("Content-Type", file.mime_type);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${file.filename}"`
    );

    return res.send(file.data);
  } catch (error) {
    console.error("Download Error:", error);
    return res.status(500).json({ error: "Failed to download file" });
  }
}

/**
 * Get file details with metadata
 */
export async function getFileDetailsController(req, res) {
  try {
    const { id } = req.params;
    const file = await getFileById(id);

    if (!file) {
      return res.status(404).json({ error: "File not found" });
    }

    // Remove binary data from response
    const { data, ...fileDetails } = file;
    return res.json(fileDetails);
  } catch (error) {
    console.error("Get File Details Error:", error);
    return res.status(500).json({ error: "Failed to fetch file details" });
  }
}

/**
 * Delete a file
 */
export async function deleteFileController(req, res) {
  try {
    const { id } = req.params;
    const userId = req.session?.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const file = await getFileById(id);
    if (!file) {
      return res.status(404).json({ error: "File not found" });
    }

    if (file.visibility === "group" && file.owner_id !== userId) {
      const groupRes = await pool.query(
        "SELECT group_id FROM group_files WHERE file_id = $1",
        [id]
      );
      const groupId = groupRes.rows[0]?.group_id;
      if (!groupId) {
        return res.status(404).json({ error: "Group association not found" });
      }
      const deletePermission = await resolveGroupPermission({
        groupId,
        userId,
        fileId: id,
        permission: "can_delete_file",
      });
      if (!deletePermission.allowed) {
        return res.status(403).json({ error: "Insufficient permissions to delete this file." });
      }
    }

    await deleteFile(id, userId);
    return res.json({ success: true });
  } catch (error) {
    if (error.message === 'Insufficient permissions') {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    console.error("Delete File Error:", error);
    return res.status(500).json({ error: "Failed to delete file" });
  }
}

/**
 * Search files
 */
export async function searchFilesController(req, res) {
  try {
    const userId = req.session?.user?.id;
    const {
      q = '',
      course_id,
      project_id,
      tags,
      group_name,
      group_id,
      owner,
      visibility,
      mime_type,
      scope,
      limit = 50,
      offset = 0,
    } = req.query;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const filters = {
      course_id: course_id || null,
      project_id: project_id || null,
      tags: tags ? (Array.isArray(tags) ? tags : tags.split(',')) : [],
      group_name: group_name || null,
      group_id: group_id || null,
      owner: owner || null,
      visibility: visibility || null,
      mime_type: mime_type || null,
      scope: scope || null,
    };

    const files = await searchFiles(userId, q, filters, parseInt(limit), parseInt(offset));
    return res.json({ files, count: files.length });
  } catch (error) {
    console.error("Search Files Error:", error);
    return res.status(500).json({ error: "Failed to search files" });
  }
}

/**
 * Get user's files
 */
export async function getUserFilesController(req, res) {
  try {
    const userId = req.session?.user?.id;
    const { limit = 50, offset = 0 } = req.query;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const files = await getUserFiles(userId, parseInt(limit), parseInt(offset));
    return res.json({ files, count: files.length });
  } catch (error) {
    console.error("Get User Files Error:", error);
    return res.status(500).json({ error: "Failed to fetch user files" });
  }
}

/**
 * Get file version history
 */
export async function getFileVersionsController(req, res) {
  try {
    const { fileId } = req.params;
    const { limit = 20 } = req.query;

    const versions = await getFileVersions(fileId, parseInt(limit));
    return res.json({ versions, count: versions.length });
  } catch (error) {
    console.error("Get File Versions Error:", error);
    return res.status(500).json({ error: "Failed to fetch file versions" });
  }
}

/**
 * Get specific file version
 */
export async function getFileVersionController(req, res) {
  try {
    const { fileId, versionNumber } = req.params;
    const version = await getFileVersion(fileId, parseInt(versionNumber));

    if (!version) {
      return res.status(404).json({ error: "Version not found" });
    }

    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="version-${versionNumber}.bin"`
    );

    return res.send(version.data);
  } catch (error) {
    console.error("Get File Version Error:", error);
    return res.status(500).json({ error: "Failed to fetch file version" });
  }
}

/**
 * Add tag to file
 */
export async function addTagController(req, res) {
  try {
    const { fileId } = req.params;
    const { tag } = req.body;
    const userId = req.session?.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!tag) {
      return res.status(400).json({ error: 'Tag is required' });
    }

    await addTagToFile(fileId, userId, tag);
    return res.json({ success: true });
  } catch (error) {
    if (error.message === 'Insufficient permissions') {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    console.error("Add Tag Error:", error);
    return res.status(500).json({ error: "Failed to add tag" });
  }
}

/**
 * Remove tag from file
 */
export async function removeTagController(req, res) {
  try {
    const { fileId, tag } = req.params;
    const userId = req.session?.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await removeTagFromFile(fileId, userId, tag);
    return res.json({ success: true });
  } catch (error) {
    if (error.message === 'Insufficient permissions') {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    console.error("Remove Tag Error:", error);
    return res.status(500).json({ error: "Failed to remove tag" });
  }
}

/**
 * Update file metadata
 */
export async function updateFileMetadataController(req, res) {
  try {
    const { id } = req.params;
    const userId = req.session?.user?.id;
    const { tags, courseId, projectId } = req.body || {};

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const normalizedTags = Array.isArray(tags)
      ? tags
      : typeof tags === "string"
      ? tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)
      : null;

    const updated = await updateFileMetadata(id, userId, {
      tags: normalizedTags,
      courseId,
      projectId,
    });

    return res.json({ success: true, file: updated });
  } catch (error) {
    if (error.message === "Insufficient permissions") {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    if (error.message === "File not found") {
      return res.status(404).json({ error: "File not found" });
    }
    console.error("Update Metadata Error:", error);
    return res.status(500).json({ error: "Failed to update file metadata" });
  }
}
