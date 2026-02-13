import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import { downloadFileHybrid, listLocalMappedFiles, updateFileMetadataHybrid } from '../../services/hybridFileService';
import {
  SearchBar,
  FilterSidebar,
  FileResultsList,
  FileMetadataEditor,
} from '../components/SearchComponents';
import '../styles/search-page.scss';

/**
 * SearchPage Component
 * Main search and file discovery interface
 */
export default function SearchPage() {
  // Search and filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    courseId: '',
    projectId: '',
    tags: [],
    visibility: '',
  });
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  // Edit state
  const [editingFile, setEditingFile] = useState(null);
  const [showMetadataEditor, setShowMetadataEditor] = useState(false);

  // Pagination
  const pageSize = 20;
  const offset = (currentPage - 1) * pageSize;
  const hasLocalBridge = typeof window !== 'undefined' && !!window.ccLocal?.db;

  /**
   * Fetch files based on search and filters
   */
  const performSearch = useCallback(async () => {
    if (!searchTerm && !Object.values(filters).some((v) => v)) {
      setFiles([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const [remoteResult, localFiles] = await Promise.all([
        (async () => {
          const params = new URLSearchParams();

          if (searchTerm) params.append('q', searchTerm);
          if (filters.courseId) params.append('course_id', filters.courseId);
          if (filters.projectId) params.append('project_id', filters.projectId);
          if (filters.tags && filters.tags.length > 0) {
            params.append('tags', filters.tags.join(','));
          }
          if (filters.visibility) params.append('visibility', filters.visibility);
          params.append('limit', pageSize);
          params.append('offset', offset);

          return api(`/api/files/search?${params.toString()}`);
        })(),
        hasLocalBridge ? listLocalMappedFiles() : Promise.resolve([]),
      ]);

      const localByHash = new Map(
        localFiles.filter((file) => file.file_hash).map((file) => [file.file_hash, file])
      );

      const remoteFiles = remoteResult.files || [];
      const enrichedRemote = await Promise.all(
        remoteFiles.map(async (file) => {
          const localMatch = file.file_hash ? localByHash.get(file.file_hash) : null;
          if (localMatch) {
            return {
              ...file,
              source: 'hybrid',
              availabilityLabel: 'Available Locally',
              local_path: localMatch.local_path,
            };
          }

          try {
            const peerResult = await api(`/api/files/${file.id}/peers`, {}, { useLock: false });
            const hasPeers = Array.isArray(peerResult.peers) && peerResult.peers.some((peer) => peer.online_status);
            return {
              ...file,
              source: hasPeers ? 'peer' : 'remote',
              availabilityLabel: hasPeers ? 'Available via Peer' : 'Server Only',
            };
          } catch {
            return {
              ...file,
              source: 'remote',
              availabilityLabel: 'Server Only',
            };
          }
        })
      );

      const remoteHashes = new Set(enrichedRemote.map((file) => file.file_hash).filter(Boolean));
      const localOnly = localFiles.filter((file) => !file.file_hash || !remoteHashes.has(file.file_hash));
      const combined = [...enrichedRemote, ...localOnly];

      setFiles(combined);
      setTotalCount(combined.length);
    } catch (err) {
      console.error('Search error:', err);
      setError(err.message || 'Failed to search files');
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, filters, pageSize, offset]);

  /**
   * Trigger search when search term or filters change
   */
  useEffect(() => {
    setCurrentPage(1); // Reset to first page on new search
    performSearch();
  }, [searchTerm, filters, performSearch]);

  /**
   * Trigger search when page changes
   */
  useEffect(() => {
    performSearch();
  }, [currentPage]);

  useEffect(() => {
    const handleWatchFolderChange = () => performSearch();
    window.addEventListener('cc:watch-folder-changed', handleWatchFolderChange);
    return () => window.removeEventListener('cc:watch-folder-changed', handleWatchFolderChange);
  }, [performSearch]);

  /**
   * Handle file open
   */
  const handleOpenFile = async (fileId) => {
    const file = files.find((item) => item.id === fileId);
    if (!file) return;

    try {
      await downloadFileHybrid(file);
    } catch (err) {
      alert(err.message || 'Failed to open file');
    }
  };

  /**
   * Handle file delete
   */
  const handleDeleteFile = async (file) => {
    if (file.isLocal) {
      alert('Local files are managed from disk and cannot be deleted here.');
      return;
    }
    if (!window.confirm('Are you sure you want to delete this file?')) {
      return;
    }

    try {
      await api(`/api/files/${file.id}`, { method: 'DELETE' });
      setFiles(files.filter((f) => f.id !== file.id));
      setTotalCount(totalCount - 1);
    } catch (err) {
      alert('Failed to delete file: ' + err.message);
    }
  };

  /**
   * Handle file share
   */
  const handleShareFile = (fileId) => {
    // TODO: Implement share dialog
    alert('Share functionality coming soon!');
  };

  /**
   * Handle metadata edit
   */
  const handleEditMetadata = (file) => {
    setEditingFile(file);
    setShowMetadataEditor(true);
  };

  /**
   * Save metadata changes
   */
  const handleSaveMetadata = async (metadata) => {
    try {
      await updateFileMetadataHybrid(editingFile, metadata);
      setFiles((prev) =>
        prev.map((file) =>
          file.id === editingFile.id
            ? {
                ...file,
                course_id: metadata.courseId || null,
                project_id: metadata.projectId || null,
                tags: metadata.tags || [],
                visibility: metadata.visibility || file.visibility,
              }
            : file
        )
      );
      setShowMetadataEditor(false);
    } catch (err) {
      alert('Failed to save metadata: ' + err.message);
    }
  };

  /**
   * Get list of unique courses and projects for filter dropdowns
   */
  const getCourses = () => {
    const courses = new Set(files.map((f) => f.course_id).filter(Boolean));
    return Array.from(courses).map((c) => ({ id: c, name: c }));
  };

  const getProjects = () => {
    const projects = new Set(files.map((f) => f.project_id).filter(Boolean));
    return Array.from(projects).map((p) => ({ id: p, name: p }));
  };

  if (showMetadataEditor && editingFile) {
    return (
      <div className="search-page">
        <FileMetadataEditor
          file={editingFile}
          onSave={handleSaveMetadata}
          onCancel={() => setShowMetadataEditor(false)}
        />
      </div>
    );
  }

  return (
    <div className="search-page">
      <div className="search-header">
        <h2>Search Files</h2>
        <p>Find files by name, course, project, or tags</p>
      </div>

      <div className="search-container">
        <SearchBar onSearch={setSearchTerm} />
      </div>

      <div className="search-content">
        <FilterSidebar
          onFilterChange={setFilters}
          courses={getCourses()}
          projects={getProjects()}
        />

        <main className="search-results-area">
          <FileResultsList
            files={files}
            isLoading={isLoading}
            error={error}
            onOpen={handleOpenFile}
            onDelete={handleDeleteFile}
            onShare={handleShareFile}
            onEdit={handleEditMetadata}
            onPaginationChange={setCurrentPage}
            totalCount={totalCount}
            pageSize={pageSize}
          />
        </main>
      </div>
    </div>
  );
}
