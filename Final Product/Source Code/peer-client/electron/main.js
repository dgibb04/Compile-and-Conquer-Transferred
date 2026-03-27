import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'


import { registerDbIpcHandlers } from "./ipc/dbHandlers.js";
import { registerFileIpcHandlers } from "./ipc/fileHandlers.js";
import { startLocalFileManager } from "./files/fileManager.js";

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win = null
let localWatcher = null;

async function resolvePreloadPath() {
  const preloadCandidates = [
    path.join(__dirname, 'preload.mjs'),
    path.join(__dirname, 'preload.js'),
    path.join(process.env.APP_ROOT, 'electron', 'preload.cjs'),
  ];

  for (let i = 0; i < 40; i += 1) {
    const preloadPath = preloadCandidates.find((candidate) => fs.existsSync(candidate));
    if (preloadPath) {
      console.log('[Electron] using preload:', preloadPath);
      return preloadPath;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  console.error('[Electron] preload script not found. Checked:', preloadCandidates);
  throw new Error('No preload script found');
}

async function createWindow() {
  const preloadPath = await resolvePreloadPath();

  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  const restartLocalWatcher = () => {
    if (localWatcher) {
      try {
        localWatcher.close();
      } catch {
        // ignore watcher close errors
      }
      localWatcher = null;
    }
    localWatcher = startLocalFileManager();
  };

  registerDbIpcHandlers(ipcMain, {
    onWatchFolderChanged: restartLocalWatcher,
  });
  registerFileIpcHandlers(ipcMain);

  ipcMain.handle("local:watchFolder:pick", async () => {
    const result = await dialog.showOpenDialog(win || undefined, {
      properties: ["openDirectory", "createDirectory"],
      title: "Select Local Watch Folder",
    });
    if (result.canceled || !result.filePaths?.length) {
      return null;
    }
    return result.filePaths[0];
  });

  ipcMain.handle("local:file:saveText", async (_event, payload = {}) => {
    const defaultName = String(payload.defaultName || "editor.txt");
    const content = typeof payload.content === "string" ? payload.content : "";
    const extension = String(payload.extension || "").replace(/^\./, "").toLowerCase();

    const result = await dialog.showSaveDialog(win || undefined, {
      title: "Save File",
      defaultPath: defaultName,
      filters: extension
        ? [{ name: `${extension.toUpperCase()} File`, extensions: [extension] }]
        : undefined,
    });

    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }

    await fs.promises.writeFile(result.filePath, content, "utf8");
    return { canceled: false, filePath: result.filePath };
  });

  restartLocalWatcher(); // background scan + watch

  createWindow().catch((err) => {
    console.error('[Electron] failed to create window:', err);
    app.quit();
  });
});
 
