import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { getDbPath } from "../util/paths.js";

let db = null;

function loadSqlFile(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function getMigrationsDir() {
  return path.join(process.cwd(), "electron", "db", "migrations");
}

/**
 * Runs migrations in lexicographic order.
 */
function runMigrations(database) {
  const migrationsDir = getMigrationsDir();
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  database.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const alreadyApplied = new Set(
    database.prepare("SELECT id FROM migrations").all().map((r) => r.id)
  );

  const insertMigration = database.prepare(
    "INSERT INTO migrations (id) VALUES (?)"
  );

  for (const file of files) {
    if (alreadyApplied.has(file)) continue;
    const sql = loadSqlFile(path.join(migrationsDir, file));
    database.exec(sql);
    insertMigration.run(file);
  }
}

export function getDb() {
  if (db) return db;

  db = new Database(getDbPath());
  db.pragma("foreign_keys = ON");
  runMigrations(db);

  return db;
}