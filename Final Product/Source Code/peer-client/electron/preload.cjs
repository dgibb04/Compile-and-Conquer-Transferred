const { ipcRenderer, contextBridge } = require("electron");

console.log("[Preload CJS] script loaded");
contextBridge.exposeInMainWorld("__ccPreloadLoaded", true);

contextBridge.exposeInMainWorld("ipcRenderer", {
  on(...args) {
    const [channel, listener] = args;
    return ipcRenderer.on(channel, (event, ...rest) => listener(event, ...rest));
  },
  off(...args) {
    const [channel, ...rest] = args;
    return ipcRenderer.off(channel, ...rest);
  },
  send(...args) {
    const [channel, ...rest] = args;
    return ipcRenderer.send(channel, ...rest);
  },
  invoke(...args) {
    const [channel, ...rest] = args;
    return ipcRenderer.invoke(channel, ...rest);
  },
});

contextBridge.exposeInMainWorld("ccLocal", {
  db: {
    listLocalFiles: () => ipcRenderer.invoke("db:localFiles:list"),
    getLocalFile: (filePath) => ipcRenderer.invoke("db:localFiles:get", filePath),
    updateLocalFileMetadata: (payload) => ipcRenderer.invoke("db:localFiles:updateMetadata", payload),
    addTransferQueue: (payload) => ipcRenderer.invoke("db:transferQueue:add", payload),
    getWatchFolder: () => ipcRenderer.invoke("db:watchFolder:get"),
    setWatchFolder: (folderPath) => ipcRenderer.invoke("db:watchFolder:set", folderPath),
    listShareRules: () => ipcRenderer.invoke("db:shareRules:list"),
    upsertShareRule: (payload) => ipcRenderer.invoke("db:shareRules:upsert", payload),
    deleteShareRule: (targetPath) => ipcRenderer.invoke("db:shareRules:delete", targetPath),
  },
  files: {
    readText: (relativePath) => ipcRenderer.invoke("files:readText", relativePath),
    readBuffer: (relativePath) => ipcRenderer.invoke("files:readBuffer", relativePath),
    stat: (relativePath) => ipcRenderer.invoke("files:stat", relativePath),
  },
  system: {
    pickWatchFolder: () => ipcRenderer.invoke("local:watchFolder:pick"),
  },
});
