import express from "express";
import multer from "multer";
import {
  uploadFileController,
  listFilesController,
  downloadFileController,
  getFileDetailsController,
  deleteFileController,
  searchFilesController,
  getUserFilesController,
  getFileVersionsController,
  getFileVersionController,
  addTagController,
  removeTagController,
} from "./files.controller.js";
import { requirePermission, requireAuth } from "../../middleware/rolePermissions.js";

const router = express.Router();

// Multer: store file in memory so we can insert buffer into Postgres BYTEA
const upload = multer({ storage: multer.memoryStorage() });

/**
 * POST /api/files/upload
 * Upload a file with metadata
 * Requires: files:upload permission
 */
router.post(
  "/upload",
  requirePermission("files:upload"),
  upload.single("file"),
  uploadFileController
);

/**
 * GET /api/files
 * List all files with filtering
 */
router.get("/", listFilesController);

/**
 * GET /api/files/search
 * Search files by query and filters
 * Requires: authentication
 */
router.get("/search", requireAuth, searchFilesController);

/**
 * GET /api/files/my-files
 * Get current user's files
 * Requires: authentication
 */
router.get("/my-files", requireAuth, getUserFilesController);

/**
 * GET /api/files/:id
 * Download a file by ID
 */
router.get("/:id", downloadFileController);

/**
 * GET /api/files/:id/details
 * Get file metadata without binary data
 */
router.get("/:id/details", getFileDetailsController);

/**
 * DELETE /api/files/:id
 * Delete a file
 * Requires: files:delete permission or file ownership
 */
router.delete("/:id", requirePermission("files:delete"), deleteFileController);

/**
 * GET /api/files/:fileId/versions
 * Get file version history
 */
router.get("/:fileId/versions", getFileVersionsController);

/**
 * GET /api/files/:fileId/versions/:versionNumber
 * Download specific file version
 */
router.get("/:fileId/versions/:versionNumber", getFileVersionController);

/**
 * POST /api/files/:fileId/tags
 * Add tag to file
 * Requires: authentication
 */
router.post("/:fileId/tags", requireAuth, addTagController);

/**
 * DELETE /api/files/:fileId/tags/:tag
 * Remove tag from file
 * Requires: authentication
 */
router.delete("/:fileId/tags/:tag", requireAuth, removeTagController);

export default router;
