import { getDb } from "../db/index.js";
import { getConfiguredWatchFolder, setConfiguredWatchFolder } from "../files/watchConfig.js";

function parseJsonArray(value) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function registerDbIpcHandlers(ipcMain, options = {}) {
  const db = getDb();
  const onWatchFolderChanged = options.onWatchFolderChanged || (() => {});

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

  ipcMain.handle("db:localFiles:updateMetadata", (_event, payload = {}) => {
    const filePath = String(payload.path || "").replaceAll("\\", "/");
    if (!filePath) {
      throw new Error("File path is required");
    }

    const current = db
      .prepare("SELECT metadata_json FROM local_files WHERE path = ?")
      .get(filePath);
    if (!current) {
      throw new Error("Local file not found");
    }

    let existingMetadata = {};
    if (current.metadata_json) {
      try {
        existingMetadata = JSON.parse(current.metadata_json) || {};
      } catch {
        existingMetadata = {};
      }
    }

    const nextMetadata = {
      ...existingMetadata,
      ...(payload.metadata || {}),
    };

    db.prepare(
      `
        UPDATE local_files
        SET metadata_json = ?, last_seen_at = datetime('now')
        WHERE path = ?
      `
    ).run(JSON.stringify(nextMetadata), filePath);

    return { success: true };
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

  ipcMain.handle("db:watchFolder:get", () => {
    return { path: getConfiguredWatchFolder() };
  });

  ipcMain.handle("db:watchFolder:set", (_event, folderPath) => {
    const saved = setConfiguredWatchFolder(folderPath);
    onWatchFolderChanged(saved);
    return { path: saved };
  });

  ipcMain.handle("db:shareRules:list", () => {
    return db
      .prepare(
        `
          SELECT
            id,
            target_path,
            target_type,
            visibility,
            all_groups,
            groups_json,
            include_children,
            created_at,
            updated_at
          FROM local_share_rules
          ORDER BY LENGTH(target_path) DESC, target_path ASC
        `
      )
      .all()
      .map((rule) => ({
        id: rule.id,
        target_path: rule.target_path,
        target_type: rule.target_type,
        visibility: rule.visibility,
        all_groups: !!rule.all_groups,
        groups: parseJsonArray(rule.groups_json),
        include_children: !!rule.include_children,
        created_at: rule.created_at,
        updated_at: rule.updated_at,
      }));
  });

  ipcMain.handle("db:shareRules:upsert", (_event, payload = {}) => {
    const targetPath = String(payload.targetPath || "").replaceAll("\\", "/");
    const targetType = payload.targetType === "folder" ? "folder" : "file";
    const visibility = ["private", "public", "group"].includes(payload.visibility)
      ? payload.visibility
      : "private";
    const allGroups = payload.allGroups ? 1 : 0;
    const groups = Array.isArray(payload.groupIds) ? payload.groupIds : [];
    const includeChildren = payload.includeChildren ? 1 : 0;

    db.prepare(
      `
        INSERT INTO local_share_rules (
          target_path,
          target_type,
          visibility,
          all_groups,
          groups_json,
          include_children,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        ON CONFLICT(target_path) DO UPDATE SET
          target_type = excluded.target_type,
          visibility = excluded.visibility,
          all_groups = excluded.all_groups,
          groups_json = excluded.groups_json,
          include_children = excluded.include_children,
          updated_at = datetime('now')
      `
    ).run(
      targetPath,
      targetType,
      visibility,
      allGroups,
      JSON.stringify(groups),
      includeChildren
    );

    return { success: true };
  });

  ipcMain.handle("db:shareRules:delete", (_event, targetPath) => {
    db.prepare("DELETE FROM local_share_rules WHERE target_path = ?").run(
      String(targetPath || "").replaceAll("\\", "/")
    );
    return { success: true };
  });
}
