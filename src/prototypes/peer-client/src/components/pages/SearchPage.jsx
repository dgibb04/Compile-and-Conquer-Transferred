import React, { useState, useEffect, useCallback } from 'react';
import { useNavigation } from '../context/NavigationContext';
import { api } from '../api/client';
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
  const { currentUser } = useNavigation();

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
      const params = new URLSearchParams();

      if (searchTerm) params.append('q', searchTerm);
      if (filters.courseId) params.append('course_id', filters.courseId);
      if (filters.projectId) params.append('project_id', filters.projectId);
      if (filters.tags && filters.tags.length > 0) {
        params.append('tags', filters.tags.join(','));
      }
      params.append('limit', pageSize);
      params.append('offset', offset);

      const response = await api(`/api/files/search?${params.toString()}`);
      setFiles(response.files || []);
      setTotalCount(response.count || 0);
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

  /**
   * Handle file open
   */
  const handleOpenFile = (fileId) => {
    // Navigate to file viewer or download
    window.location.href = `/api/files/${fileId}`;
  };

  /**
   * Handle file delete
   */
  const handleDeleteFile = async (fileId) => {
    if (!window.confirm('Are you sure you want to delete this file?')) {
      return;
    }

    try {
      await api(`/api/files/${fileId}`, { method: 'DELETE' });
      setFiles(files.filter((f) => f.id !== fileId));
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
      // TODO: Implement metadata update API
      alert('Metadata update coming soon!');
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
            onPaginationChange={setCurrentPage}
            totalCount={totalCount}
            pageSize={pageSize}
          />
        </main>
      </div>
    </div>
  );
}
