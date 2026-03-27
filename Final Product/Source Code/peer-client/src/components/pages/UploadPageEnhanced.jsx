import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigation } from "../../context/NavigationContext";
import { fetchMyGroups } from "../../api/groups";
import { API_BASE_URL } from "../../api/config.js";

/**
 * Enhanced Upload Page with Metadata
 */
export default function UploadPage() {
  const { currentUser } = useNavigation();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    file: null,
    courseId: "",
    projectId: "",
    tags: [],
    currentTag: "",
  });
  const [destination, setDestination] = useState("personal");
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [groupsError, setGroupsError] = useState(null);

  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [error, setError] = useState(null);

  const normalizedGroups = useMemo(
    () =>
      (groups || []).map((group) => ({
        id: group.id || group.group_id || group.groupId,
        name: group.name || group.group_name || group.title || "Untitled group",
      })),
    [groups]
  );

  useEffect(() => {
    let isMounted = true;

    async function loadGroups() {
      if (!currentUser) return;
      setGroupsLoading(true);
      setGroupsError(null);
      try {
        const mine = await fetchMyGroups();
        if (!isMounted) return;
        setGroups(mine || []);
        if (!selectedGroupId && mine?.[0]?.id) {
          setSelectedGroupId(mine[0].id);
        }
      } catch (err) {
        if (!isMounted) return;
        setGroupsError(err?.message || "Unable to load groups");
      } finally {
        if (isMounted) setGroupsLoading(false);
      }
    }

    loadGroups();
    return () => {
      isMounted = false;
    };
  }, [currentUser]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData((prev) => ({ ...prev, file }));
      setError(null);
    }
  };

  const handleAddTag = () => {
    const tag = formData.currentTag.trim().toLowerCase();
    if (tag && !formData.tags.includes(tag)) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, tag],
        currentTag: "",
      }));
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.file) {
      setError("Please select a file");
      return;
    }

    if (destination === "group" && !selectedGroupId) {
      setError("Please select a group");
      return;
    }

    setIsUploading(true);
    setError(null);
    setUploadStatus(null);

    try {
      const uploadFormData = new FormData();
      uploadFormData.append("file", formData.file);
      if (formData.courseId) uploadFormData.append("courseId", formData.courseId);
      if (formData.projectId) uploadFormData.append("projectId", formData.projectId);
      if (formData.tags.length > 0) uploadFormData.append("tags", formData.tags.join(","));
      const visibility = destination === "group" ? "group" : "private";
      uploadFormData.append("visibility", visibility);
      if (destination === "group" && selectedGroupId) {
        uploadFormData.append("groupId", selectedGroupId);
      }

      const xhr = new XMLHttpRequest();
      xhr.withCredentials = true;

      xhr.upload.addEventListener("progress", (event) => {
        if (event.lengthComputable) {
          const percentComplete = (event.loaded / event.total) * 100;
          setUploadProgress(percentComplete);
        }
      });

      xhr.addEventListener("load", () => {
        if (xhr.status === 200) {
          const response = JSON.parse(xhr.responseText);
          window.dispatchEvent(new CustomEvent("cc:peer-inventory-dirty"));
          setUploadStatus({
            success: true,
            message: `File uploaded successfully! (ID: ${response.fileId})`,
            fileId: response.fileId,
          });
          setFormData({
            file: null,
            courseId: "",
            projectId: "",
            tags: [],
            currentTag: "",
          });
          if (fileInputRef.current) fileInputRef.current.value = "";
          setUploadProgress(0);
        } else {
          const response = JSON.parse(xhr.responseText);
          setError(response.error || "Upload failed");
        }
        setIsUploading(false);
      });

      xhr.addEventListener("error", () => {
        setError("Upload failed. Please try again.");
        setIsUploading(false);
      });

      xhr.open("POST", `${API_BASE_URL}/api/files/upload`);
      xhr.send(uploadFormData);
    } catch (err) {
      console.error("Upload error:", err);
      setError(err.message || "Failed to upload file");
      setIsUploading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <div className="flex flex-1 justify-center py-12 px-6 lg:px-12">
        <div className="flex flex-col max-w-6xl w-full flex-1 gap-6">
        <div className="flex flex-wrap items-end justify-between gap-8 mb-12 border-b border-(--color-border) pb-8">
          <h1 className="text-4xl md:text-6xl font-light tracking-tighter text-(--color-text-strong) leading-[0.9]">
            Upload Files
          </h1>
          <div className="text-right">
            <p className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-muted)">
              Upload documents with metadata and choose who can access them
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-8 rounded-sm border border-(--color-border) bg-(--color-bg) p-8 shadow-sm"
        >
          <div className="flex flex-col gap-4">
            <label
              htmlFor="file-input"
              className="flex flex-col items-center justify-center gap-3 rounded-sm border-2 border-dashed border-(--color-border-strong) bg-(--color-bg-subtle) p-10 text-center hover:bg-(--color-bg-muted) transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 bg-(--color-bg) rounded-sm border border-(--color-border) flex items-center justify-center text-2xl">
                 <span className="material-symbols-rounded text-(--color-text-muted)">folder_open</span>
              </div>
              <div className="flex flex-col gap-1">
                  <div className="text-(--color-text-strong) font-bold text-sm uppercase tracking-wider">Drag & drop your file here</div>
                  <span className="text-(--color-text-muted) text-xs font-mono">or click to select</span>
              </div>
              <input
                ref={fileInputRef}
                id="file-input"
                type="file"
                onChange={handleFileChange}
                disabled={isUploading}
                className="hidden"
              />
            </label>

            {formData.file && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-sm border border-(--color-border) bg-(--color-bg-subtle) px-4 py-3 text-(--color-text-strong)">
                <div className="flex flex-col">
                     <div className="font-bold text-sm">{formData.file.name}</div>
                     <div className="text-[10px] text-(--color-text-tertiary) uppercase tracking-wider">Ready for upload</div>
                </div>
                <div className="text-(--color-text-muted) text-xs font-mono border border-(--color-border) px-2 py-1 rounded-sm bg-(--color-bg)">
                  {(formData.file.size / 1024 / 1024).toFixed(2)} MB
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <h2 className="text-(--color-text-strong) text-sm font-bold uppercase tracking-wider border-b border-(--color-border) pb-2">Destination</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setDestination("personal")}
                className={`flex flex-col gap-2 rounded-sm border px-4 py-4 text-left transition-all ${
                  destination === "personal"
                    ? "border-accent bg-accent/5 text-(--color-text-strong)"
                    : "border-(--color-border) bg-(--color-bg-subtle) text-(--color-text-muted) hover:border-(--color-border-strong) hover:text-(--color-text-strong)"
                }`}
              >
                <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${destination === 'personal' ? 'bg-accent' : 'bg-(--color-border-strong)'}`}></div>
                    <span className="font-bold text-sm uppercase tracking-wider">Personal</span>
                </div>
                <span className="text-xs opacity-80 pl-4">Only you can access this file.</span>
              </button>
              <button
                type="button"
                onClick={() => setDestination("group")}
                className={`flex flex-col gap-2 rounded-sm border px-4 py-4 text-left transition-all ${
                  destination === "group"
                    ? "border-accent bg-accent/5 text-(--color-text-strong)"
                    : "border-(--color-border) bg-(--color-bg-subtle) text-(--color-text-muted) hover:border-(--color-border-strong) hover:text-(--color-text-strong)"
                }`}
              >
                 <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${destination === 'group' ? 'bg-accent' : 'bg-(--color-border-strong)'}`}></div>
                    <span className="font-bold text-sm uppercase tracking-wider">Group</span>
                </div>
                <span className="text-xs opacity-80 pl-4">Share with members of a group.</span>
              </button>
            </div>

            {destination === "group" && (
              <div className="flex flex-col gap-3 rounded-sm border border-(--color-border) bg-(--color-bg-subtle) p-4 mt-2">
                <label className="text-(--color-text-strong) text-xs font-bold uppercase tracking-wider" htmlFor="group-select">
                  Select a group
                </label>
                <select
                  id="group-select"
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  disabled={isUploading || groupsLoading}
                  className="h-10 px-3 bg-(--color-bg) border border-(--color-border-strong) text-(--color-text-strong) rounded-sm text-sm focus:border-accent focus:outline-none transition-colors"
                >
                  <option value="">Choose a group...</option>
                  {normalizedGroups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
                {groupsLoading && (
                  <p className="text-(--color-text-muted) text-xs">Loading groups...</p>
                )}
                {groupsError && (
                  <p className="text-(--color-text-muted) text-xs">{groupsError}</p>
                )}
                {!groupsLoading && !groupsError && normalizedGroups.length === 0 && (
                  <p className="text-(--color-text-muted) text-xs">You are not in any groups yet.</p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <h2 className="text-(--color-text-strong) text-sm font-bold uppercase tracking-wider border-b border-(--color-border) pb-2">File Metadata</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-(--color-text-strong) text-xs font-bold uppercase tracking-wider" htmlFor="course-id">
                  Course ID (Optional)
                </label>
                <input
                  id="course-id"
                  type="text"
                  value={formData.courseId}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, courseId: e.target.value }))
                  }
                  placeholder="e.g., CS101"
                  disabled={isUploading}
                  className="h-10 px-3 bg-(--color-bg-subtle) border border-(--color-border) text-(--color-text-strong) rounded-sm text-sm focus:border-accent focus:outline-none transition-colors"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-(--color-text-strong) text-xs font-bold uppercase tracking-wider" htmlFor="project-id">
                  Project ID (Optional)
                </label>
                <input
                  id="project-id"
                  type="text"
                  value={formData.projectId}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, projectId: e.target.value }))
                  }
                  placeholder="e.g., project-1"
                  disabled={isUploading}
                  className="h-10 px-3 bg-(--color-bg-subtle) border border-(--color-border) text-(--color-text-strong) rounded-sm text-sm focus:border-accent focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-(--color-text-strong) text-xs font-bold uppercase tracking-wider" htmlFor="tag-input">
                Tags (Optional)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="tag-input"
                  type="text"
                  value={formData.currentTag}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, currentTag: e.target.value }))
                  }
                  placeholder="Add a tag and press Enter"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  disabled={isUploading}
                  className="flex-1 h-10 px-3 bg-(--color-bg-subtle) border border-(--color-border) text-(--color-text-strong) rounded-sm text-sm focus:border-accent focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  disabled={isUploading}
                  className="h-10 px-6 bg-(--color-bg-subtle) border border-(--color-border-strong) text-(--color-text-strong) text-[10px] font-bold uppercase tracking-wider hover:bg-(--color-bg-muted) transition-colors rounded-sm"
                >
                  Add tag
                </button>
              </div>

              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.tags.map((tag) => (
                    <span
                      key={tag}
                      className="flex items-center gap-2 rounded-sm bg-(--color-bg-subtle) border border-(--color-border) px-2 py-1 text-xs text-(--color-text-strong)"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        disabled={isUploading}
                        className="text-(--color-text-muted) hover:text-red-500 font-bold"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {isUploading && (
            <div className="flex flex-col gap-2">
              <div className="h-2 w-full rouded-sm bg-(--color-bg-subtle)">
                <div
                  className="h-2 rounded-sm bg-accent"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-(--color-text-muted) text-xs font-mono text-right">
                {Math.round(uploadProgress)}% UPLOADED
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-sm border border-red-500/50 bg-red-500/10 px-4 py-3 text-red-500 text-sm font-mono">
              ERROR: {error}
            </div>
          )}
          {uploadStatus && (
            <div className="rounded-sm border border-green-500/50 bg-green-500/10 px-4 py-3 text-green-500 text-sm font-mono">
              SUCCESS: {uploadStatus.message}
            </div>
          )}

          <button
            type="submit"
            disabled={isUploading || !formData.file}
            className="flex items-center justify-center rounded-sm h-12 px-4 bg-accent text-white text-sm font-bold uppercase tracking-wider hover:bg-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUploading ? "Uploading..." : "Upload File"}
          </button>
        </form>
      </div>
    </div>
    </div>
  );
}
