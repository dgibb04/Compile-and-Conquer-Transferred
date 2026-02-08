export class LocalFileProvider {
  async listFiles() {
    return window.db.all(`
      SELECT path, hash, metadata, updated_at
      FROM local_files
      ORDER BY updated_at DESC
    `);
  }

  async readFile(path) {
    return window.fs.readFile(path);
  }
}