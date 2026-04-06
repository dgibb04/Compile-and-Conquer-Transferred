export async function listLocalFiles() {
  return window.ccLocal.db.listLocalFiles();
}

export async function getLocalFile(path) {
  return window.ccLocal.db.getLocalFile(path);
}

export async function readLocalTextFile(path) {
  return window.ccLocal.files.readText(path);
}

export async function readLocalBinaryFile(path) {
  return window.ccLocal.files.readBuffer(path);
}