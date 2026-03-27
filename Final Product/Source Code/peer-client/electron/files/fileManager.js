import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import chokidar from "chokidar";

import { getDb } from "../db/index.js";
import { getConfiguredWatchFolder } from "./watchConfig.js";

function isIgnored(filePath) {
  const name = path.basename(filePath);
  if (name.startsWith(".")) return true;
  if (name === "node_modules") return true;
  return false;
}

function hashFile(fullPath) {
  const h = crypto.createHash("sha256");
  const stream = fs.createReadStream(fullPath);

  return new Promise((resolve, reject) => {
    stream.on("data", (chunk) => h.update(chunk));
    stream.on("end", () => resolve(h.digest("hex")));
    stream.on("error", reject);
  });
}

function relativeToWatch(fullPath) {
  const base = getConfiguredWatchFolder();
  return path.relative(base, fullPath).replaceAll("\\", "/");
}

export function startLocalFileManager() {
  const db = getDb();
  const watchDir = getConfiguredWatchFolder();

  const upsert = db.prepare(`
    INSERT INTO local_files (path, hash, size, mtime_ms, metadata_json, last_seen_at)
    VALUES (@path, @hash, @size, @mtime_ms, @metadata_json, datetime('now'))
    ON CONFLICT(path) DO UPDATE SET
      hash=excluded.hash,
      size=excluded.size,
      mtime_ms=excluded.mtime_ms,
      metadata_json=excluded.metadata_json,
      last_seen_at=datetime('now')
  `);

  const remove = db.prepare(`
    DELETE FROM local_files WHERE path = ?
  `);

  async function indexFile(fullPath) {
    try {
      const st = fs.statSync(fullPath);
      if (!st.isFile()) return;

      const rel = relativeToWatch(fullPath);

      // Very basic metadata. You can extend later.
      const metadata = {
        ext: path.extname(rel),
      };

      const fileHash = await hashFile(fullPath);

      upsert.run({
        path: rel,
        hash: fileHash,
        size: st.size,
        mtime_ms: st.mtimeMs,
        metadata_json: JSON.stringify(metadata),
      });
    } catch (err) {
      // Don't crash the service
      console.error("[LocalFileManager] indexFile failed:", err.message);
    }
  }

  function removeFile(fullPath) {
    try {
      const rel = relativeToWatch(fullPath);
      remove.run(rel);
    } catch (err) {
      console.error("[LocalFileManager] removeFile failed:", err.message);
    }
  }

  // Start watcher
  const watcher = chokidar.watch(watchDir, {
    ignored: (p) => isIgnored(p),
    ignoreInitial: false,
    persistent: true,
  });

  watcher.on("add", (p) => indexFile(p));
  watcher.on("change", (p) => indexFile(p));
  watcher.on("unlink", (p) => removeFile(p));

  console.log("[LocalFileManager] watching:", watchDir);

  return watcher;
}
