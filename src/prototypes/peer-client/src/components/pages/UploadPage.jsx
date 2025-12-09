import React, { useState, useEffect } from "react";
import { useNavigation } from "../../context/NavigationContext";
import { api } from "../../api/client";
import { API_BASE_URL } from "../../api/config.js";

export default function UploadPage() {
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [error, setError] = useState(null);

  const { navigateTo } = useNavigation();

  const loadFiles = async () => {
    try {
      const res = await api("/api/files", { method: "GET" });
      setFiles(res || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadFiles();
  }, []);

  const handleUpload = async () => {
    setError(null);
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      // Custom FormData upload using API_BASE_URL
      const response = await fetch(`${API_BASE_URL}/api/files/upload`, {
        method: "POST",
        body: formData,
        credentials: "include",   // VERY IMPORTANT
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setError(data?.error || "Upload failed");
        return;
      }

      setSelectedFile(null);
      loadFiles();
    } catch (err) {
      setError(err.message);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) overflow-x-hidden px-4 sm:px-10 lg:px-40 py-8 sm:py-12">
      <div className="w-full max-w-[960px] mx-auto flex flex-col gap-8">

        {/* Page Title */}
        <div className="flex flex-col gap-3">
          <h1 className="text-(--color-text) text-3xl sm:text-4xl font-black">
            Upload Files
          </h1>
          <p className="text-(--color-text-muted) text-base">
            Upload your documents securely to your StudyShare database.
          </p>
        </div>

        {/* Upload Box */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`border-2 border-dashed rounded-xl p-10 transition-colors 
            ${dragging ? "bg-(--color-bg-button-hover)" : "bg-(--color-bg)"} 
            text-center flex flex-col items-center gap-4`}
        >
          <svg className="w-10 h-10 text-(--color-text-muted) mx-auto block "  fill="none" stroke="currentColor" strokeWidth="2"
            viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M12 16v-8m0 0l-3 3m3-3l3 3m4 5v-4a4 4 0 00-4-4H5a4 4 0 00-4 4v4" />
          </svg>

          <p className="text-(--color-text-muted)">
            Drag & Drop your file here
          </p>

          <span className="text-(--color-text-muted)">or</span>

          <label
            className="cursor-pointer bg-(--color-bg-button) hover:bg-(--color-bg-button-hover)
            text-(--color-text) px-4 py-2 rounded-lg text-sm font-bold transition-colors"
          >
            Choose File
            <input
              type="file"
              className="hidden"
              onChange={(e) => setSelectedFile(e.target.files[0])}
            />
          </label>
        </div>

        {/* Selected File */}
        {selectedFile && (
        <div className="rounded-lg border border-(--color-border) bg-(--color-bg) p-4 flex flex-col sm:flex-row justify-between items-center">
            <p className="text-(--color-text)">
              Selected: <strong>{selectedFile.name}</strong>
            </p>

            <div className="flex gap-3 mt-3 sm:mt-0">
              <button
                onClick={handleUpload}
                className="bg-(--color-bg-button-primary) hover:bg-(--color-bg-button-primary-hover)
                text-(--color-text-on-primary) px-4 py-2 rounded-lg text-sm font-bold"
              >
                Upload to Database
              </button>

              <button
                onClick={() => setSelectedFile(null)}
                className="bg-(--color-bg-button) hover:bg-(--color-bg-button-hover)
                text-(--color-text) px-4 py-2 rounded-lg text-sm font-bold"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Files List */}
        <div className="flex flex-col gap-4">
          <h2 className="text-(--color-text) text-2xl font-bold">Uploaded Files</h2>

          {files.length === 0 ? (
            <p className="text-(--color-text-muted)">No files uploaded yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {files.map((f) => (
                <div
                  key={f.id}
                  className="rounded-lg border border-(--color-border) bg-(--color-bg) p-4 flex justify-between items-center"
                >
                  <div>
                    <p className="text-(--color-text) font-bold">{f.filename}</p>
                  </div>

                  <a
                    href={`http://localhost:4000/download/${f.id}`}
                    className="text-(--color-accent) font-bold hover:underline text-sm"
                  >
                    Download
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}