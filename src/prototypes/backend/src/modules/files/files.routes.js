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
  updateFileMetadataController,
} from "./files.controller.js";
import {
  getPeersWithFileController,
  getPeerAvailabilityBatchController,
} from "../peers/peers.controller.js";
import { requireAuth } from "../../middleware/rolePermissions.js";

const router = express.Router();

// Multer: store file in memory so we can insert buffer into Postgres BYTEA
const upload = multer({ storage: multer.memoryStorage() });

/**
 * POST /api/files/upload
 * Upload a file with metadata
 * Requires: authentication
 * Group uploads are further checked with group-level can_upload permission.
 */
router.post(
  "/upload",
  requireAuth,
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
 * POST /api/files/peers/availability
 * Batch availability for multiple file IDs
 */
router.post("/peers/availability", requireAuth, getPeerAvailabilityBatchController);

/**
 * GET /api/files/:id/peers
 * Get peers that currently announce this file
 */
router.get("/:id/peers", getPeersWithFileController);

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
 * Requires: authentication (ownership checked in controller)
 */
router.delete("/:id", requireAuth, deleteFileController);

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

/**
 * PUT /api/files/:id/metadata
 * Update file metadata (tags/course/project)
 * Requires: authentication
 */
router.put("/:id/metadata", requireAuth, updateFileMetadataController);

export default router;
