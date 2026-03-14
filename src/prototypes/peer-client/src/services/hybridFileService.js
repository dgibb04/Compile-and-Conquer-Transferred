import { api } from "../api/client";
import {
  downloadFileFromServer,
  downloadFileFromSpecificPeer,
  downloadFileWithPeerStrategy,
  getFileWithPeerInfo,
} from "../api/peerFileService";

function hasLocalBridge() {
  return (
    typeof window !== "undefined" &&
    window.ccLocal &&
    window.ccLocal.db &&
    window.ccLocal.files
  );
}

function getFolderPath(relativePath = "") {
  if (!relativePath.includes("/")) return "";
  return relativePath.split("/").slice(0, -1).join("/");
}

function getFolderAncestors(folderPath = "") {
  const normalized = String(folderPath || "").replaceAll("\\", "/");
  if (!normalized) return [""];
  const parts = normalized.split("/").filter(Boolean);
  const ancestors = [];
  for (let i = parts.length; i >= 0; i -= 1) {
    ancestors.push(parts.slice(0, i).join("/"));
  }
  return ancestors;
}

function resolveFolderRule(folderPath, rules = []) {
  const ancestors = getFolderAncestors(folderPath);
  for (const candidate of ancestors) {
    const rule = rules.find((item) => {
      if (item.target_type !== "folder") return false;
      if (item.target_path !== candidate) return false;
      if (candidate === folderPath) return true;
      return !!item.include_children;
    });
    if (rule) return rule;
  }
  return null;
}

function extToMime(ext = "") {
  const normalized = ext.toLowerCase();
  if (normalized === ".txt") return "text/plain";
  if (normalized === ".md") return "text/markdown";
  if (normalized === ".json") return "application/json";
  if (normalized === ".pdf") return "application/pdf";
  if (normalized === ".png") return "image/png";
  if (normalized === ".jpg" || normalized === ".jpeg") return "image/jpeg";
  return normalized ? `file/${normalized.slice(1)}` : "application/octet-stream";
}

function mapLocalFile(row, shareRules = []) {
  const metadata = row?.metadata || {};
  const ext = metadata.ext || "";
  const filename = row?.path?.split("/").pop() || row?.path || "local-file";
  const updatedAt = row?.mtime_ms ? new Date(row.mtime_ms).toISOString() : row?.last_seen_at || null;
  const folderPath = getFolderPath(row?.path || "");
  const effectiveRule = resolveFolderRule(folderPath, shareRules);
  const effectiveVisibility = effectiveRule?.visibility || metadata.visibility || "private";

  return {
    id: `local:${row.path}`,
    source: "local",
    isLocal: true,
    local_path: row.path,
    filename,
    mime_type: extToMime(ext),
    owner_name: "Local Device",
    owner_email: null,
    group_name: "Local",
    tags: Array.isArray(metadata.tags) ? metadata.tags : ["local"],
    size_bytes: row?.size ?? null,
    course_id: metadata.course_id || null,
    project_id: metadata.project_id || null,
    visibility: effectiveVisibility,
    updated_at: updatedAt,
    hash: row?.hash || null,
    file_hash: row?.hash || null,
    metadata,
    effective_rule: effectiveRule || null,
    availabilityLabel: "Available Locally",
  };
}

function mergeRemoteAndLocal(remoteFiles, localRows, shareRules = []) {
  const localFiles = (localRows || []).map((row) => mapLocalFile(row, shareRules));
  const localByHash = new Map();

  for (const localFile of localFiles) {
    if (!localFile.hash) continue;
    if (!localByHash.has(localFile.hash)) {
      localByHash.set(localFile.hash, localFile);
    }
  }

  const mergedRemote = (remoteFiles || []).map((file) => {
    const localMatch = file.file_hash ? localByHash.get(file.file_hash) : null;
    if (localMatch) {
      return {
        ...file,
        source: "hybrid",
        isLocal: false,
        local_path: localMatch.local_path,
        availabilityLabel: "Available Locally",
      };
    }

    return {
      ...file,
      source: "remote",
      isLocal: false,
      availabilityLabel: "Server Only",
    };
  });

  const remoteHashes = new Set(
    mergedRemote.map((file) => file.file_hash).filter(Boolean)
  );
  const localOnly = localFiles.filter((file) => !file.hash || !remoteHashes.has(file.hash));

  return [...mergedRemote, ...localOnly];
}

export async function listMyFilesHybrid() {
  try {
    const response = await api("/api/files/search?scope=mine", {}, { useLock: false });
    const remoteFiles = response.files || [];
    if (!hasLocalBridge()) {
      return {
        files: remoteFiles.map((file) => ({
          ...file,
          source: "remote",
          isLocal: false,
          availabilityLabel: "Server Only",
        })),
        source: "remote",
      };
    }
    const [localRows, shareRules] = await Promise.all([
      window.ccLocal.db.listLocalFiles(),
      window.ccLocal.db.listShareRules?.() || [],
    ]);
    return { files: mergeRemoteAndLocal(remoteFiles, localRows, shareRules), source: "hybrid" };
  } catch (remoteErr) {
    if (!hasLocalBridge()) throw remoteErr;
    const [localRows, shareRules] = await Promise.all([
      window.ccLocal.db.listLocalFiles(),
      window.ccLocal.db.listShareRules?.() || [],
    ]);
    return { files: (localRows || []).map((row) => mapLocalFile(row, shareRules)), source: "local" };
  }
}

export async function listSharedFilesHybrid() {
  try {
    const response = await api("/api/files/search?scope=shared", {}, { useLock: false });
    const remoteFiles = (response.files || []).map((file) => ({
      ...file,
      source: "remote",
      isLocal: false,
    }));
    return { files: remoteFiles, source: "remote" };
  } catch (remoteErr) {
    if (!hasLocalBridge()) throw remoteErr;
    const localRows = await window.ccLocal.db.listLocalFiles();
    return { files: (localRows || []).map(mapLocalFile), source: "local-fallback" };
  }
}

export async function listLocalMappedFiles() {
  if (!hasLocalBridge()) return [];
  const [localRows, shareRules] = await Promise.all([
    window.ccLocal.db.listLocalFiles(),
    window.ccLocal.db.listShareRules?.() || [],
  ]);
  return (localRows || []).map((row) => mapLocalFile(row, shareRules));
}

export async function updateFileMetadataHybrid(file, metadata) {
  if (!file) {
    throw new Error("File is required");
  }

  if (file.isLocal || String(file.id || "").startsWith("local:")) {
    if (!window?.ccLocal?.db?.updateLocalFileMetadata) {
      throw new Error("Local metadata API unavailable");
    }
    const localPath = file.local_path || String(file.id || "").replace(/^local:/, "");
    await window.ccLocal.db.updateLocalFileMetadata({
      path: localPath,
      metadata: {
        course_id: metadata.courseId || null,
        project_id: metadata.projectId || null,
        tags: Array.isArray(metadata.tags) ? metadata.tags : [],
        visibility: metadata.visibility || "private",
      },
    });
    return { success: true };
  }

  return api(`/api/files/${file.id}/metadata`, {
    method: "PUT",
    body: JSON.stringify({
      courseId: metadata.courseId || null,
      projectId: metadata.projectId || null,
      tags: Array.isArray(metadata.tags) ? metadata.tags : [],
    }),
  });
}

export async function downloadFileHybrid(file) {
  if (file?.peer_only) {
    await downloadFileViaPeerHybrid(file);
    return;
  }

  if (file?.isLocal && hasLocalBridge()) {
    const bytes = await window.ccLocal.files.readBuffer(file.local_path);
    const blob = new Blob([new Uint8Array(bytes)], { type: file.mime_type || "application/octet-stream" });
    triggerDownload(blob, file.filename || "local-file");
    return;
  }

  let blob = null;
  try {
    const details = await getFileWithPeerInfo(file.id);
    blob = await downloadFileWithPeerStrategy(file.id, details);
  } catch (_peerErr) {
    blob = await downloadFileFromServer(file.id);
  }
  triggerDownload(blob, file.filename || "download");
}

export async function downloadFileViaServerHybrid(file) {
  if (!file) throw new Error("File is required");
  if (file?.peer_only) {
    throw new Error("This file is peer-only and cannot be downloaded from the server");
  }

  if (file?.isLocal && hasLocalBridge()) {
    const bytes = await window.ccLocal.files.readBuffer(file.local_path);
    const blob = new Blob([new Uint8Array(bytes)], {
      type: file.mime_type || "application/octet-stream",
    });
    triggerDownload(blob, file.filename || "local-file");
    return;
  }

  const blob = await downloadFileFromServer(file.id);
  triggerDownload(blob, file.filename || "download");
}

export async function downloadFileViaPeerHybrid(file) {
  if (!file) throw new Error("File is required");
  if (file?.isLocal) {
    throw new Error("Local files do not use peer transfer");
  }

  if (file?.peer_only && file?.peer_id) {
    const blob = await downloadFileFromSpecificPeer({
      peerId: file.peer_id,
      fileId: file.share_id || file.id,
      fileName: file.filename,
      requestPath: file.relative_path || null,
    });
    triggerDownload(blob, file.filename || "download");
    return;
  }

  if (file?.peer_only && !file?.peer_id) {
    throw new Error("Peer-only file is missing peer metadata");
  }

  const details = await getFileWithPeerInfo(file.id);
  const onlinePeers = (details?.availablePeers || []).filter((peer) => peer.online_status);
  if (onlinePeers.length === 0) {
    throw new Error("No live peers available for this file");
  }

  const blob = await downloadFileWithPeerStrategy(file.id, details, {
    allowServerFallback: false,
  });
  triggerDownload(blob, file.filename || "download");
}

function triggerDownload(blob, filename) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
