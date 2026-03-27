import { ipcRenderer, contextBridge } from 'electron'

console.log('[Preload] script loaded');

contextBridge.exposeInMainWorld('__ccPreloadLoaded', true);

// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld('ipcRenderer', {
  on(...args) {
    const [channel, listener] = args
    return ipcRenderer.on(channel, (event, ...args) => listener(event, ...args))
  },
  off(...args) {
    const [channel, ...omit] = args
    return ipcRenderer.off(channel, ...omit)
  },
  send(...args) {
    const [channel, ...omit] = args
    return ipcRenderer.send(channel, ...omit)
  },
  invoke(...args) {
    const [channel, ...omit] = args
    return ipcRenderer.invoke(channel, ...omit)
  },
  // You can expose other APTs you need here.
  // ...
});

contextBridge.exposeInMainWorld("ccLocal", {
  db: {
    listLocalFiles: () => ipcRenderer.invoke("db:localFiles:list"),
    getLocalFile: (filePath) => ipcRenderer.invoke("db:localFiles:get", filePath),
    updateLocalFileMetadata: (payload) => ipcRenderer.invoke("db:localFiles:updateMetadata", payload),
    addTransferQueue: (payload) =>
      ipcRenderer.invoke("db:transferQueue:add", payload),
    getWatchFolder: () => ipcRenderer.invoke("db:watchFolder:get"),
    setWatchFolder: (folderPath) => ipcRenderer.invoke("db:watchFolder:set", folderPath),
    listShareRules: () => ipcRenderer.invoke("db:shareRules:list"),
    upsertShareRule: (payload) => ipcRenderer.invoke("db:shareRules:upsert", payload),
    deleteShareRule: (targetPath) => ipcRenderer.invoke("db:shareRules:delete", targetPath),
  },
  files: {
    readText: (relativePath) =>
      ipcRenderer.invoke("files:readText", relativePath),
    readBuffer: (relativePath) =>
      ipcRenderer.invoke("files:readBuffer", relativePath),
    stat: (relativePath) => ipcRenderer.invoke("files:stat", relativePath),
  },
  system: {
    pickWatchFolder: () => ipcRenderer.invoke("local:watchFolder:pick"),
    saveTextFile: (payload) => ipcRenderer.invoke("local:file:saveText", payload),
  },
});
