import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { getDbPath } from "../util/paths.js";

let db = null;

function loadSqlFile(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function getMigrationsDir() {
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    process.env.APP_ROOT
      ? path.join(process.env.APP_ROOT, "electron", "db", "migrations")
      : null,
    path.join(moduleDir, "migrations"),
    path.join(process.cwd(), "electron", "db", "migrations"),
  ].filter(Boolean);

  const existing = candidates.find((candidate) => fs.existsSync(candidate));
  if (existing) return existing;

  throw new Error(
    `Unable to locate SQLite migrations directory. Checked: ${candidates.join(", ")}`
  );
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
