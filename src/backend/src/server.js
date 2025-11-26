
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

// -------------------------------
// DATABASE SETUP
// -------------------------------
const db = new sqlite3.Database("files.db", (err) => {
  if (err) {
    console.error("Error opening database:", err);
  } else {
    db.run(
      `
      CREATE TABLE IF NOT EXISTS files (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT,
        mime_type TEXT,
        data BLOB
      )
    `,
      (err) => {
        if (err) console.error("Error creating table:", err);
        else console.log("Database ready.");
      }
    );
  }
});

// -------------------------------
// MULTER (STORE IN MEMORY FOR DB)
// -------------------------------
const upload = multer({ storage: multer.memoryStorage() });

// -------------------------------
// UPLOAD FILE → SAVE INTO DB
// -------------------------------
app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  const { originalname, mimetype, buffer } = req.file;

  db.run(
    "INSERT INTO files (filename, mime_type, data) VALUES (?, ?, ?)",
    [originalname, mimetype, buffer],
    function (err) {
      if (err) {
        console.error("DB Insert Error:", err);
        return res.status(500).send("Database error");
      }

      res.json({ message: "Upload successful", id: this.lastID });
    }
  );
});

// -------------------------------
// RETURN FILE LIST FOR UPLOAD PAGE
// -------------------------------
app.get("/files", (req, res) => {
  db.all("SELECT id, filename FROM files", (err, rows) => {
    if (err) {
      console.error("DB Fetch Error:", err);
      return res.status(500).send("Database error");
    }
    res.json(rows);
  });
});

// -------------------------------
// DOWNLOAD SPECIFIC FILE
// -------------------------------
app.get("/download/:id", (req, res) => {
  db.get(
    "SELECT filename, mime_type, data FROM files WHERE id = ?",
    [req.params.id],
    (err, row) => {
      if (err || !row) {
        console.error("File not found:", err);
        return res.status(404).send("File not found");
      }

      res.setHeader("Content-Type", row.mime_type);
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${row.filename}"`
      );

      res.send(row.data);
    }
  );
});

// -------------------------------
// START SERVER
// -------------------------------
const PORT = 4000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});