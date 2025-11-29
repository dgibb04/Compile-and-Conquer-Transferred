// app.js
import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import cors from 'cors';
import multer from 'multer';
import sqlite3 from 'sqlite3';

// local imports
import { sessionConfig } from './config/session.js';
import authRoutes from './modules/auth/auth.routes.js';

const app = express();

// Core middleware
app.use(helmet());
app.use(express.json());

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(session(sessionConfig));

// -------------------------------
// DATABASE SETUP
// -------------------------------
const sqlite = sqlite3.verbose();
const db = new sqlite.Database("files.db", (err) => {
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
// AUTH ROUTES
// -------------------------------
app.use('/api/auth', authRoutes);

// -------------------------------
// HEALTH CHECK
// -------------------------------
app.get('/api/health', (req, res) => res.send({ ok: true }));

// -------------------------------
// FILE ROUTES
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

app.get("/files", (req, res) => {
  db.all("SELECT id, filename FROM files", (err, rows) => {
    if (err) {
      console.error("DB Fetch Error:", err);
      return res.status(500).send("Database error");
    }
    res.json(rows);
  });
});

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

export default app;
