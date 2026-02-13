import React, { useState, useCallback } from 'react';
import '../styles/search-page.scss';

/**
 * SearchBar Component
 * Provides search input with real-time suggestions
 */
export function SearchBar({ onSearch, placeholder = "Search files..." }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const handleChange = (e) => {
    const term = e.target.value;
    setSearchTerm(term);
    onSearch(term);
  };

  const handleClear = () => {
    setSearchTerm('');
    onSearch('');
  };

  return (
    <div className="search-bar">
      <input
        type="text"
        value={searchTerm}
        onChange={handleChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder}
        className="search-input"
      />
      {searchTerm && (
        <button onClick={handleClear} className="search-clear">
          ✕
        </button>
      )}
      <span className="search-icon">🔍</span>
    </div>
  );
}

/**
 * FilterSidebar Component
 * Provides filtering options for files
 */
export function FilterSidebar({ onFilterChange, courses = [], projects = [] }) {
  const [filters, setFilters] = useState({
    courseId: '',
    projectId: '',
    tags: [],
    visibility: '',
  });

  const handleCourseChange = (courseId) => {
    const newFilters = { ...filters, courseId };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleProjectChange = (projectId) => {
    const newFilters = { ...filters, projectId };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleVisibilityChange = (visibility) => {
    const newFilters = { ...filters, visibility };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleTagToggle = (tag) => {
    const newTags = filters.tags.includes(tag)
      ? filters.tags.filter((t) => t !== tag)
      : [...filters.tags, tag];
    const newFilters = { ...filters, tags: newTags };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  return (
    <aside className="filter-sidebar">
      <h3>Filters</h3>

      {/* Course Filter */}
      {courses.length > 0 && (
        <div className="filter-group">
          <label>Course</label>
          <select
            value={filters.courseId}
            onChange={(e) => handleCourseChange(e.target.value)}
            className="filter-select"
          >
            <option value="">All Courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Project Filter */}
      {projects.length > 0 && (
        <div className="filter-group">
          <label>Project</label>
          <select
            value={filters.projectId}
            onChange={(e) => handleProjectChange(e.target.value)}
            className="filter-select"
          >
            <option value="">All Projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Visibility Filter */}
      <div className="filter-group">
        <label>Visibility</label>
        <div className="filter-checkboxes">
          {['private', 'group', 'public'].map((vis) => (
            <label key={vis} className="filter-checkbox">
              <input
                type="radio"
                name="visibility"
                value={vis}
                checked={filters.visibility === vis}
                onChange={(e) => handleVisibilityChange(e.target.value)}
              />
              <span>{vis.charAt(0).toUpperCase() + vis.slice(1)}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Clear Filters */}
      <button
        onClick={() => {
          const cleared = {
            courseId: '',
            projectId: '',
            tags: [],
            visibility: '',
          };
          setFilters(cleared);
          onFilterChange(cleared);
        }}
        className="clear-filters-btn"
      >
        Clear All Filters
      </button>
    </aside>
  );
}

/**
 * FileCard Component
 * Displays individual file with metadata
 */
export function FileCard({ file, onOpen, onDelete, onShare, onEdit }) {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  const getVisibilityBadge = (visibility) => {
    const badges = {
      private: '🔒 Private',
      group: '👥 Group',
      public: '🌐 Public',
    };
    return badges[visibility] || visibility;
  };

  return (
    <div className="file-card">
      <div className="file-header">
        <h4 className="file-name">{file.filename}</h4>
        <span className="visibility-badge">{getVisibilityBadge(file.visibility)}</span>
      </div>
      {file.availabilityLabel && (
        <div className="source-badge-row">
          <span className={`source-badge source-${file.availabilityLabel.toLowerCase().replace(/\s+/g, '-')}`}>
            {file.availabilityLabel}
          </span>
        </div>
      )}

      <div className="file-metadata">
        <div className="metadata-item">
          <span className="label">Owner:</span>
          <span className="value">{file.owner_name || 'Unknown'}</span>
        </div>

        {file.course_id && (
          <div className="metadata-item">
            <span className="label">Course:</span>
            <span className="value">{file.course_id}</span>
          </div>
        )}

        {file.project_id && (
          <div className="metadata-item">
            <span className="label">Project:</span>
            <span className="value">{file.project_id}</span>
          </div>
        )}

        <div className="metadata-item">
          <span className="label">Updated:</span>
          <span className="value">{formatDate(file.updated_at)}</span>
        </div>
      </div>

      {file.tags && file.tags.length > 0 && (
        <div className="tags-container">
          {file.tags.map((tag) => (
            <span key={tag} className="tag">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="file-actions">
        <button onClick={() => onOpen(file.id)} className="btn-primary">
          Open
        </button>
        <button onClick={() => onEdit(file)} className="btn-secondary">
          Edit
        </button>
        <button onClick={() => onShare(file.id)} className="btn-secondary">
          Share
        </button>
        <button onClick={() => onDelete(file)} className="btn-danger">
          {file.isLocal ? "Local" : "Delete"}
        </button>
      </div>
    </div>
  );
}

/**
 * FileResultsList Component
 * Displays paginated list of files
 */
export function FileResultsList({
  files,
  isLoading,
  error,
  onOpen,
  onDelete,
  onShare,
  onEdit,
  onPaginationChange,
  totalCount,
  pageSize = 20,
}) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(totalCount / pageSize);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    onPaginationChange(page);
  };

  if (isLoading) {
    return <div className="loading">Loading files...</div>;
  }

  if (error) {
    return <div className="error">Error: {error}</div>;
  }

  if (!files || files.length === 0) {
    return <div className="no-results">No files found</div>;
  }

  return (
    <div className="file-results">
      <div className="results-header">
        <p>Found {totalCount} file(s)</p>
      </div>

      <div className="file-grid">
        {files.map((file) => (
          <FileCard
            key={file.id}
            file={file}
            onOpen={onOpen}
            onDelete={onDelete}
            onShare={onShare}
            onEdit={onEdit}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button
            onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="pagination-btn"
          >
            ← Previous
          </button>

          <div className="page-info">
            Page {currentPage} of {totalPages}
          </div>

          <button
            onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="pagination-btn"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * FileMetadataEditor Component
 * Form for editing file metadata
 */
export function FileMetadataEditor({ file, onSave, onCancel }) {
  const [metadata, setMetadata] = useState({
    courseId: file?.course_id || '',
    projectId: file?.project_id || '',
    tags: file?.tags || [],
    visibility: file?.visibility || 'private',
    newTag: '',
  });

  const handleAddTag = () => {
    if (metadata.newTag && !metadata.tags.includes(metadata.newTag)) {
      setMetadata({
        ...metadata,
        tags: [...metadata.tags, metadata.newTag],
        newTag: '',
      });
    }
  };

  const handleRemoveTag = (tag) => {
    setMetadata({
      ...metadata,
      tags: metadata.tags.filter((t) => t !== tag),
    });
  };

  return (
    <div className="metadata-editor">
      <h3>Edit File Metadata</h3>

      <div className="form-group">
        <label>Course ID</label>
        <input
          type="text"
          value={metadata.courseId}
          onChange={(e) => setMetadata({ ...metadata, courseId: e.target.value })}
          placeholder="e.g., CS101"
        />
      </div>

      <div className="form-group">
        <label>Project ID</label>
        <input
          type="text"
          value={metadata.projectId}
          onChange={(e) => setMetadata({ ...metadata, projectId: e.target.value })}
          placeholder="e.g., project-1"
        />
      </div>

      <div className="form-group">
        <label>Visibility</label>
        <select
          value={metadata.visibility}
          onChange={(e) => setMetadata({ ...metadata, visibility: e.target.value })}
        >
          <option value="private">Private</option>
          <option value="group">Group</option>
          <option value="public">Public</option>
        </select>
      </div>

      <div className="form-group">
        <label>Tags</label>
        <div className="tag-input-group">
          <input
            type="text"
            value={metadata.newTag}
            onChange={(e) => setMetadata({ ...metadata, newTag: e.target.value })}
            placeholder="Add a tag..."
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
          />
          <button onClick={handleAddTag}>Add Tag</button>
        </div>

        <div className="tags-list">
          {metadata.tags.map((tag) => (
            <span key={tag} className="tag-item">
              {tag}
              <button
                onClick={() => handleRemoveTag(tag)}
                className="tag-remove"
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="form-actions">
        <button onClick={() => onSave(metadata)} className="btn-primary">
          Save
        </button>
        <button onClick={onCancel} className="btn-secondary">
          Cancel
        </button>
      </div>
    </div>
  );
}
