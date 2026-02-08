import { getDb } from "../db/index.js";

export function registerDbIpcHandlers(ipcMain) {
  const db = getDb();

  ipcMain.handle("db:localFiles:list", () => {
    return db
      .prepare(
        `
        SELECT path, hash, size, mtime_ms, metadata_json, last_seen_at
        FROM local_files
        ORDER BY path ASC
      `
      )
      .all()
      .map((row) => ({
        ...row,
        metadata: row.metadata_json ? JSON.parse(row.metadata_json) : null,
        metadata_json: undefined,
      }));
  });

  ipcMain.handle("db:localFiles:get", (_event, filePath) => {
    const row = db
      .prepare(
        `
        SELECT path, hash, size, mtime_ms, metadata_json, last_seen_at
        FROM local_files
        WHERE path = ?
      `
      )
      .get(filePath);

    if (!row) return null;

    return {
      ...row,
      metadata: row.metadata_json ? JSON.parse(row.metadata_json) : null,
      metadata_json: undefined,
    };
  });

  ipcMain.handle("db:transferQueue:add", (_event, payload) => {
    const stmt = db.prepare(`
      INSERT INTO transfer_queue (direction, path, hash, peer_id, priority)
      VALUES (?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      payload.direction,
      payload.path ?? null,
      payload.hash ?? null,
      payload.peer_id ?? null,
      payload.priority ?? 0
    );

    return { id: info.lastInsertRowid };
  });
}