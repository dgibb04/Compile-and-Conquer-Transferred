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
    <div className="relative flex min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) overflow-x-hidden px-4 sm:px-10 lg:px-40 py-8 sm:py-12">
      <div className="w-full max-w-[960px] mx-auto flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-(--color-text) text-3xl sm:text-4xl font-black">
            Upload Files
          </h1>
          <p className="text-(--color-text-muted) text-base">
            Upload documents with metadata and choose who can access them.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-6 rounded-lg border border-(--color-border) bg-(--color-bg) p-6 shadow-sm"
        >
          <div className="flex flex-col gap-4">
            <label
              htmlFor="file-input"
              className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-(--color-border) bg-(--color-bg) p-8 text-center hover:bg-(--color-bg-card-hover) transition-colors"
            >
              <span className="text-3xl">📁</span>
              <div className="text-(--color-text)">Drag & drop your file here</div>
              <span className="text-(--color-text-muted) text-sm">or click to select</span>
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
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-(--color-border) bg-(--color-bg-button) px-4 py-3 text-(--color-text)">
                <div className="font-semibold">{formData.file.name}</div>
                <div className="text-(--color-text-muted) text-sm">
                  {(formData.file.size / 1024 / 1024).toFixed(2)} MB
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-(--color-text) text-lg font-bold">Destination</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDestination("personal")}
                className={`flex flex-col gap-2 rounded-lg border px-4 py-3 text-left transition-colors ${
                  destination === "personal"
                    ? "border-transparent bg-(--color-bg-button-primary) text-(--color-text-on-primary)"
                    : "border-(--color-border) bg-(--color-bg-button) text-(--color-text) hover:bg-(--color-bg-button-hover)"
                }`}
              >
                <span className="font-semibold">Personal</span>
                <span className="text-sm opacity-80">Only you can access this file.</span>
              </button>
              <button
                type="button"
                onClick={() => setDestination("group")}
                className={`flex flex-col gap-2 rounded-lg border px-4 py-3 text-left transition-colors ${
                  destination === "group"
                    ? "border-transparent bg-(--color-bg-button-primary) text-(--color-text-on-primary)"
                    : "border-(--color-border) bg-(--color-bg-button) text-(--color-text) hover:bg-(--color-bg-button-hover)"
                }`}
              >
                <span className="font-semibold">Group</span>
                <span className="text-sm opacity-80">Share with members of a group.</span>
              </button>
            </div>

            {destination === "group" && (
              <div className="flex flex-col gap-2 rounded-lg border border-(--color-border) bg-(--color-bg) p-4">
                <label className="text-(--color-text) text-sm font-semibold" htmlFor="group-select">
                  Select a group
                </label>
                <select
                  id="group-select"
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  disabled={isUploading || groupsLoading}
                  className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-4 py-3 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
                >
                  <option value="">Choose a group...</option>
                  {normalizedGroups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
                {groupsLoading && (
                  <p className="text-(--color-text-muted) text-sm">Loading groups...</p>
                )}
                {groupsError && (
                  <p className="text-(--color-text-muted) text-sm">{groupsError}</p>
                )}
                {!groupsLoading && !groupsError && normalizedGroups.length === 0 && (
                  <p className="text-(--color-text-muted) text-sm">You are not in any groups yet.</p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-(--color-text) text-lg font-bold">File Metadata</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-(--color-text) text-sm font-semibold" htmlFor="course-id">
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
                  className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-4 py-3 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-(--color-text) text-sm font-semibold" htmlFor="project-id">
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
                  className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-4 py-3 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-(--color-text) text-sm font-semibold" htmlFor="tag-input">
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
                  className="flex-1 rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-4 py-3 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  disabled={isUploading}
                  className="flex items-center justify-center rounded-lg h-12 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
                >
                  Add tag
                </button>
              </div>

              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag) => (
                    <span
                      key={tag}
                      className="flex items-center gap-2 rounded-full bg-(--color-bg-button) px-3 py-1 text-sm text-(--color-text)"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        disabled={isUploading}
                        className="text-(--color-text-muted) hover:text-(--color-text)"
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
              <div className="h-2 w-full rounded-full bg-(--color-bg-button)">
                <div
                  className="h-2 rounded-full bg-(--color-bg-button-primary)"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-(--color-text-muted) text-sm">
                {Math.round(uploadProgress)}%
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-(--color-border) bg-(--color-bg-button) px-4 py-3 text-(--color-text)">
              {error}
            </div>
          )}
          {uploadStatus && (
            <div className="rounded-lg border border-(--color-border) bg-(--color-bg-button) px-4 py-3 text-(--color-text)">
              {uploadStatus.message}
            </div>
          )}

          <button
            type="submit"
            disabled={isUploading || !formData.file}
            className="flex items-center justify-center rounded-lg h-12 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isUploading ? "Uploading..." : "Upload File"}
          </button>
        </form>
      </div>
    </div>
  );
}
