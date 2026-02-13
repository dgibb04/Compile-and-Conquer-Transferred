const DB_NAME = "cc_web_local_v1";
const DB_VERSION = 1;
const SETTINGS_STORE = "settings";
const FILES_STORE = "files";
const RULES_STORE = "share_rules";

function isBrowser() {
  return typeof window !== "undefined";
}

function supportsWebLocalBridge() {
  return (
    isBrowser() &&
    !!window.indexedDB &&
    typeof window.showDirectoryPicker === "function"
  );
}

function openDb() {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(FILES_STORE)) {
        db.createObjectStore(FILES_STORE, { keyPath: "path" });
      }
      if (!db.objectStoreNames.contains(RULES_STORE)) {
        db.createObjectStore(RULES_STORE, { keyPath: "target_path" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(storeName, mode, run) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;
    try {
      result = run(store);
    } catch (err) {
      reject(err);
      return;
    }
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function reqAsPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getSetting(key) {
  return withStore(SETTINGS_STORE, "readonly", async (store) => {
    const row = await reqAsPromise(store.get(key));
    return row?.value;
  });
}

async function setSetting(key, value) {
  return withStore(SETTINGS_STORE, "readwrite", (store) => {
    store.put({ key, value });
  });
}

function extFromFilename(name = "") {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}

function mimeFromExt(ext = "") {
  switch (ext) {
    case ".txt":
      return "text/plain";
    case ".md":
      return "text/markdown";
    case ".json":
      return "application/json";
    case ".pdf":
      return "application/pdf";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".js":
      return "text/javascript";
    case ".ts":
      return "text/typescript";
    case ".cpp":
      return "text/x-c++src";
    case ".c":
      return "text/x-csrc";
    case ".py":
      return "text/x-python";
    default:
      return "application/octet-stream";
  }
}

async function sha256Hex(arrayBuffer) {
  const digest = await window.crypto.subtle.digest("SHA-256", arrayBuffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function ensureReadPermission(handle) {
  if (!handle || typeof handle.queryPermission !== "function") return true;
  const state = await handle.queryPermission({ mode: "read" });
  if (state === "granted") return true;
  const requested = await handle.requestPermission({ mode: "read" });
  return requested === "granted";
}

async function* walkDirectory(dirHandle, parentPath = "") {
  for await (const [name, handle] of dirHandle.entries()) {
    const relPath = parentPath ? `${parentPath}/${name}` : name;
    if (handle.kind === "directory") {
      yield* walkDirectory(handle, relPath);
      continue;
    }
    yield { relPath, fileHandle: handle };
  }
}

async function rescanWatchFolder() {
  const rootHandle = await getSetting("watch_dir_handle");
  if (!rootHandle) return { count: 0 };

  const hasPermission = await ensureReadPermission(rootHandle);
  if (!hasPermission) {
    throw new Error("Read access to selected folder was denied");
  }

  const now = new Date().toISOString();
  const nextRows = [];
  for await (const item of walkDirectory(rootHandle)) {
    const file = await item.fileHandle.getFile();
    const bytes = await file.arrayBuffer();
    const ext = extFromFilename(file.name);
    nextRows.push({
      path: item.relPath,
      hash: await sha256Hex(bytes),
      size: file.size,
      mtime_ms: file.lastModified,
      last_seen_at: now,
      metadata: {
        ext,
        mime_type: file.type || mimeFromExt(ext),
      },
      fileHandle: item.fileHandle,
    });
  }

  await withStore(FILES_STORE, "readwrite", async (store) => {
    const existing = await reqAsPromise(store.getAllKeys());
    const nextPaths = new Set(nextRows.map((row) => row.path));
    for (const stalePath of existing) {
      if (!nextPaths.has(stalePath)) {
        store.delete(stalePath);
      }
    }
    for (const row of nextRows) {
      store.put({
        ...row,
        metadata_json: JSON.stringify(row.metadata || {}),
      });
    }
  });

  return { count: nextRows.length };
}

async function listLocalFiles() {
  return withStore(FILES_STORE, "readonly", async (store) => {
    const rows = await reqAsPromise(store.getAll());
    return (rows || []).map((row) => ({
      path: row.path,
      hash: row.hash,
      size: row.size,
      mtime_ms: row.mtime_ms,
      last_seen_at: row.last_seen_at,
      metadata: row.metadata || (row.metadata_json ? JSON.parse(row.metadata_json) : {}),
    }));
  });
}

async function getLocalFile(filePath) {
  return withStore(FILES_STORE, "readonly", async (store) => {
    const row = await reqAsPromise(store.get(filePath));
    if (!row) return null;
    return {
      path: row.path,
      hash: row.hash,
      size: row.size,
      mtime_ms: row.mtime_ms,
      last_seen_at: row.last_seen_at,
      metadata: row.metadata || (row.metadata_json ? JSON.parse(row.metadata_json) : {}),
    };
  });
}

async function updateLocalFileMetadata(payload = {}) {
  const filePath = payload.path;
  if (!filePath) throw new Error("path is required");
  return withStore(FILES_STORE, "readwrite", async (store) => {
    const row = await reqAsPromise(store.get(filePath));
    if (!row) throw new Error("Local file not found");
    const nextMetadata = {
      ...(row.metadata || {}),
      ...(payload.metadata || {}),
    };
    store.put({
      ...row,
      metadata: nextMetadata,
      metadata_json: JSON.stringify(nextMetadata),
      last_seen_at: new Date().toISOString(),
    });
    return { success: true };
  });
}

async function readBuffer(relativePath) {
  const row = await withStore(FILES_STORE, "readonly", async (store) => {
    return reqAsPromise(store.get(relativePath));
  });
  if (!row?.fileHandle) throw new Error("Local file handle not found");
  const file = await row.fileHandle.getFile();
  return file.arrayBuffer();
}

async function readText(relativePath) {
  const bytes = await readBuffer(relativePath);
  return new TextDecoder("utf-8").decode(bytes);
}

async function stat(relativePath) {
  const row = await withStore(FILES_STORE, "readonly", async (store) => {
    return reqAsPromise(store.get(relativePath));
  });
  if (!row) throw new Error("Local file not found");
  return {
    size: row.size,
    mtimeMs: row.mtime_ms,
    exists: true,
  };
}

async function listShareRules() {
  return withStore(RULES_STORE, "readonly", async (store) => {
    const rows = await reqAsPromise(store.getAll());
    return (rows || []).map((rule) => ({
      target_type: rule.target_type || "folder",
      target_path: rule.target_path || "",
      visibility: rule.visibility || "private",
      include_children: rule.include_children !== false,
      all_groups: !!rule.all_groups,
      groups: Array.isArray(rule.groups) ? rule.groups : [],
      updated_at: rule.updated_at || null,
    }));
  });
}

async function upsertShareRule(payload = {}) {
  const targetPath = String(payload.targetPath || "");
  const visibility = ["private", "public", "group"].includes(payload.visibility)
    ? payload.visibility
    : "private";
  const groups = Array.isArray(payload.groupIds) ? payload.groupIds : [];
  return withStore(RULES_STORE, "readwrite", (store) => {
    store.put({
      target_path: targetPath,
      target_type: payload.targetType || "folder",
      visibility,
      include_children: payload.includeChildren !== false,
      all_groups: !!payload.allGroups,
      groups,
      updated_at: new Date().toISOString(),
    });
  });
}

async function deleteShareRule(targetPath) {
  return withStore(RULES_STORE, "readwrite", (store) => {
    store.delete(String(targetPath || ""));
  });
}

async function pickWatchFolder() {
  const handle = await window.showDirectoryPicker({ mode: "read" });
  await setSetting("watch_dir_handle", handle);
  await setSetting("watch_dir_name", handle.name || "");
  await rescanWatchFolder();
  return handle.name || "Selected Folder";
}

async function getWatchFolder() {
  const name = (await getSetting("watch_dir_name")) || "";
  return { path: name };
}

async function setWatchFolder(folderPathOrName) {
  void folderPathOrName;
  // Web mode cannot set arbitrary OS paths; user must pick via picker.
  throw new Error("Web mode requires selecting a folder with the picker");
}

async function saveTextFile(payload = {}) {
  const relativePath = payload.relativePath || payload.path;
  const text = typeof payload.contents === "string" ? payload.contents : "";
  if (relativePath) {
    const row = await withStore(FILES_STORE, "readonly", async (store) => {
      return reqAsPromise(store.get(relativePath));
    });
    if (row?.fileHandle && typeof row.fileHandle.createWritable === "function") {
      const writable = await row.fileHandle.createWritable();
      await writable.write(text);
      await writable.close();
      await rescanWatchFolder();
      return { success: true, path: relativePath };
    }
  }
  if (typeof window.showSaveFilePicker === "function") {
    const handle = await window.showSaveFilePicker({
      suggestedName: payload.filename || "document.txt",
    });
    const writable = await handle.createWritable();
    await writable.write(text);
    await writable.close();
    await rescanWatchFolder().catch(() => {});
    return { success: true, path: payload.filename || "saved-file" };
  }
  throw new Error("Save file is not supported in this browser");
}

export function installWebLocalBridge(options = {}) {
  const { force = false } = options;
  if (!supportsWebLocalBridge()) return false;
  if (window.ccLocal && !force) return true;

  window.ccLocal = {
    platform: "web",
    db: {
      listLocalFiles,
      getLocalFile,
      updateLocalFileMetadata,
      addTransferQueue: async () => ({ success: true }),
      getWatchFolder,
      setWatchFolder,
      listShareRules,
      upsertShareRule,
      deleteShareRule,
    },
    files: {
      readBuffer,
      readText,
      stat,
    },
    system: {
      pickWatchFolder,
      saveTextFile,
      rescanWatchFolder,
    },
  };
  window.__ccWebLocalInstalled = true;
  return true;
}
