import fs from "node:fs";
import path from "node:path";

import { getDb } from "../db/index.js";
import { getWatchFolder as getDefaultWatchFolder } from "../util/paths.js";

const WATCH_FOLDER_KEY = "watch_folder";

export function getConfiguredWatchFolder() {
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM app_settings WHERE key = ?")
    .get(WATCH_FOLDER_KEY);

  if (row?.value && fs.existsSync(row.value)) {
    return row.value;
  }

  const fallback = getDefaultWatchFolder();
  db.prepare(
    `
      INSERT INTO app_settings (key, value, updated_at)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_at = datetime('now')
    `
  ).run(WATCH_FOLDER_KEY, fallback);
  return fallback;
}

export function setConfiguredWatchFolder(folderPath) {
  if (!folderPath || typeof folderPath !== "string") {
    throw new Error("Folder path is required");
  }

  const normalized = path.resolve(folderPath);
  if (!fs.existsSync(normalized) || !fs.statSync(normalized).isDirectory()) {
    throw new Error("Selected path must be an existing folder");
  }

  const db = getDb();
  db.prepare(
    `
      INSERT INTO app_settings (key, value, updated_at)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_at = datetime('now')
    `
  ).run(WATCH_FOLDER_KEY, normalized);

  return normalized;
}
