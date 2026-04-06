import path from "node:path";
import os from "node:os";
import fs from "node:fs";

export function getAppDataDir() {
  // Cross-platform safe directory
  const base =
    process.platform === "win32"
      ? process.env.APPDATA
      : process.platform === "darwin"
      ? path.join(os.homedir(), "Library", "Application Support")
      : path.join(os.homedir(), ".config");

  const dir = path.join(base, "CompileConquer");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function getDbPath() {
  return path.join(getAppDataDir(), "local.sqlite");
}

export function getWatchFolder() {
  // You can make this configurable later
  const dir = path.join(os.homedir(), "CompileConquer");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}