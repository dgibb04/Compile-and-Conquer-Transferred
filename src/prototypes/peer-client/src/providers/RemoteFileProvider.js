import { API_BASE_URL } from "../api/config";

export class RemoteFileProvider {
  async listFiles() {
    const res = await fetch(`${API_BASE_URL}/api/files`, {
      credentials: "include",
    });
    if (!res.ok) throw new Error("Backend unavailable");
    return res.json();
  }

  async readFile(path) {
    const res = await fetch(`${API_BASE_URL}/api/files/read?path=${encodeURIComponent(path)}`, {
      credentials: "include",
    });
    if (!res.ok) throw new Error("Backend unavailable");
    return res.arrayBuffer();
  }
}
