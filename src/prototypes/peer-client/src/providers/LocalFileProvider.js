export class LocalFileProvider {
  async listFiles() {
    if (!window?.ccLocal?.db?.listLocalFiles) {
      return [];
    }
    return window.ccLocal.db.listLocalFiles();
  }

  async readFile(path) {
    if (!window?.ccLocal?.files?.readBuffer) {
      throw new Error("Local file bridge unavailable");
    }
    return window.ccLocal.files.readBuffer(path);
  }
}
