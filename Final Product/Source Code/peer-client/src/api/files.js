import { api } from "./client";

export async function deleteFile(fileId) {
  return api(`/api/files/${fileId}`, {
    method: "DELETE",
  });
}
