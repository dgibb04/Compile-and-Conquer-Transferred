import express from "express";
import multer from "multer";
import {
  uploadFileController,
  listFilesController,
  downloadFileController
} from "./files.controller.js";

const router = express.Router();

// Multer: store file in memory so we can insert buffer into Postgres BYTEA
const upload = multer({ storage: multer.memoryStorage() });

/**
 * POST /api/files/upload
 * Upload a file into Postgres
 */
router.post("/upload", upload.single("file"), uploadFileController);

/**
 * GET /api/files
 * List all files
 */
router.get("/", listFilesController);

/**
 * GET /api/files/:id
 * Download a file by ID
 */
router.get("/:id", downloadFileController);

export default router;
