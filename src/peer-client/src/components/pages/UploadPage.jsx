import React, { useState, useEffect } from "react";
import axios from "axios";

export default function UploadPage() {
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);

  const loadFiles = async () => {
    const res = await axios.get("http://localhost:4000/files");
    setFiles(res.data);
  };

  useEffect(() => {
    loadFiles();
  }, []);

  const handleUpload = async (file) => {
    const formData = new FormData();
    formData.append("file", file);

    await axios.post("http://localhost:4000/upload", formData);
    loadFiles();
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  };

  return (
    <div style={{ padding: 20 }}>

      <h2>File Upload & Download (SQLite + Node.js + React)</h2>

      {/* Drag and Drop Upload */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        style={{
          border: "2px dashed gray",
          padding: 40,
          marginBottom: 20,
          background: dragging ? "#eef" : "#fafafa"
        }}
      >
        Drag & Drop file here
      </div>

      {/* Regular Input Upload */}
      <input type="file" onChange={(e) => handleUpload(e.target.files[0])} />

      <h3 style={{ marginTop: 30 }}>Files:</h3>
      <ul>
        {files.map((f) => (
          <li key={f.id}>
            {f.filename}{" "}
            <a href={`http://localhost:4000/download/${f.id}`}>Download</a>
          </li>
        ))}
      </ul>
    </div>
  );
}

