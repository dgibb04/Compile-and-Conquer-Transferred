import { getLocalFile, readLocalTextFile } from "./localFiles.js";

export async function readFileSmart(path) {
  const local = await getLocalFile(path);
  if (local) return readLocalTextFile(path);

  // fallback
  const res = await fetch(`/api/files/read?path=${encodeURIComponent(path)}`);
  if (!res.ok) throw new Error("Remote read failed");
  return res.text();
}