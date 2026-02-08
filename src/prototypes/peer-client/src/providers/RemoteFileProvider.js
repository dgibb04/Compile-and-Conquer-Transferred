export class RemoteFileProvider {
  async listFiles() {
    const res = await fetch("/api/files");
    if (!res.ok) throw new Error("Backend unavailable");
    return res.json();
  }

  async readFile(path) {
    const res = await fetch(`/api/files/read?path=${encodeURIComponent(path)}`);
    if (!res.ok) throw new Error("Backend unavailable");
    return res.arrayBuffer();
  }
}