import fs from "node:fs";
import path from "node:path";
import { getConfiguredWatchFolder } from "../files/watchConfig.js";

function resolveSafePath(relativePath) {
  const base = getConfiguredWatchFolder();
  const full = path.resolve(base, relativePath);

  if (!full.startsWith(base)) {
    throw new Error("Invalid path (outside watch folder)");
  }

  return full;
}

export function registerFileIpcHandlers(ipcMain) {
  ipcMain.handle("files:readText", async (_event, relativePath) => {
    const full = resolveSafePath(relativePath);
    return fs.readFileSync(full, "utf8");
  });

  ipcMain.handle("files:readBuffer", async (_event, relativePath) => {
    const full = resolveSafePath(relativePath);
    const buf = fs.readFileSync(full);
    // Return as Uint8Array (safe over IPC)
    return new Uint8Array(buf);
  });

  ipcMain.handle("files:stat", async (_event, relativePath) => {
    const full = resolveSafePath(relativePath);
    const st = fs.statSync(full);
    return {
      size: st.size,
      mtimeMs: st.mtimeMs,
      isFile: st.isFile(),
    };
  });
}
