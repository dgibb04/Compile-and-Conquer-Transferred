import {
  storeFile,
  getAllFiles,
  getFileById
} from "./files.service.js";

/**
 * Handle file upload
 */
export async function uploadFileController(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const { originalname, mimetype, buffer } = req.file;

    const id = await storeFile(originalname, mimetype, buffer);

    return res.json({ success: true, fileId: id });
  } catch (error) {
    console.error("Upload Error:", error);
    return res.status(500).json({ error: "Failed to upload file" });
  }
}

/**
 * List all files
 */
export async function listFilesController(req, res) {
  try {
    const files = await getAllFiles();
    return res.json(files);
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
    const file = await getFileById(id);

    if (!file) {
      return res.status(404).json({ error: "File not found" });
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
