import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api/client';

const formatBytes = (bytes) => {
    if (bytes === null || bytes === undefined) return '—';
    if (bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    const value = bytes / Math.pow(1024, index);
    return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
};

const formatDate = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString();
};

export default function SharedFilesPage() {
    const [searchTerm, setSearchTerm] = useState('');
    const [tagFilter, setTagFilter] = useState('');
    const [groupFilter, setGroupFilter] = useState('');
    const [ownerFilter, setOwnerFilter] = useState('');
    const [courseFilter, setCourseFilter] = useState('');
    const [projectFilter, setProjectFilter] = useState('');
    const [allFiles, setAllFiles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchFiles = async () => {
            setLoading(true);
            setError('');
            try {
                const response = await api('/api/files/search?scope=shared', {}, { useLock: false });
                const results = response.files || [];
                setAllFiles(results);
            } catch (err) {
                console.error('Failed to load shared files:', err);
                setError(err.message || 'Failed to load shared files');
            } finally {
                setLoading(false);
            }
        };

        fetchFiles();
    }, []);

    const normalizedTagFilters = useMemo(
        () =>
            tagFilter
                .split(',')
                .map((tag) => tag.trim().toLowerCase())
                .filter(Boolean),
        [tagFilter]
    );

    const filteredFiles = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();
        const groupQuery = groupFilter.trim().toLowerCase();
        const ownerQuery = ownerFilter.trim().toLowerCase();
        const courseQuery = courseFilter.trim().toLowerCase();
        const projectQuery = projectFilter.trim().toLowerCase();

        return allFiles.filter((file) => {
            const filename = (file.filename || '').toLowerCase();
            const mime = (file.mime_type || '').toLowerCase();
            const owner = `${file.owner_name || ''} ${file.owner_email || ''}`.trim().toLowerCase();
            const groupName = (file.group_name || '').toLowerCase();
            const courseId = (file.course_id || '').toLowerCase();
            const projectId = (file.project_id || '').toLowerCase();
            const tags = (file.tags || []).map((tag) => tag.toLowerCase());

            if (search) {
                const matchesSearch =
                    filename.includes(search) ||
                    mime.includes(search) ||
                    owner.includes(search) ||
                    groupName.includes(search) ||
                    courseId.includes(search) ||
                    projectId.includes(search) ||
                    tags.some((tag) => tag.includes(search));
                if (!matchesSearch) return false;
            }

            if (normalizedTagFilters.length > 0) {
                const matchesTags = normalizedTagFilters.some((filter) =>
                    tags.some((tag) => tag.includes(filter))
                );
                if (!matchesTags) return false;
            }

            if (groupQuery && !groupName.includes(groupQuery)) return false;
            if (ownerQuery && !owner.includes(ownerQuery)) return false;
            if (courseQuery && !courseId.includes(courseQuery)) return false;
            if (projectQuery && !projectId.includes(projectQuery)) return false;

            return true;
        });
    }, [
        allFiles,
        searchTerm,
        normalizedTagFilters,
        groupFilter,
        ownerFilter,
        courseFilter,
        projectFilter,
    ]);

    const sortedFiles = useMemo(() => {
        const data = [...filteredFiles];
        data.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
        return data;
    }, [filteredFiles]);

    return (
        <div
            className="relative flex h-auto min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) group/design-root overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="layout-container flex h-full grow flex-col">
                <div className="px-40 flex flex-1 justify-center py-5">
                    <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
                        <div className="flex flex-wrap justify-between gap-3 p-4">
                            <div className="flex min-w-72 flex-col gap-3">
                                <p className="text-(--color-text) tracking-light text-[32px] font-bold leading-tight">Shared Files</p>
                                <p className="text-(--color-text-muted) text-sm font-normal leading-normal">Files shared with you from groups and collaborators</p>
                            </div>
                        </div>

                        <div className="px-4 py-3">
                            <label className="flex flex-col min-w-40 h-12 w-full">
                                <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                                    <div className="text-(--color-text-muted) flex border-none bg-(--color-bg-button) items-center justify-center pl-4 rounded-l-lg border-r-0">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z" />
                                        </svg>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search shared files"
                                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-(--color-text) focus:outline-0 focus:ring-0 border-none bg-(--color-bg-button) focus:border-none h-full placeholder:text-(--color-text-muted) px-4 rounded-l-none border-l-0 pl-2 text-base font-normal leading-normal"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                            </label>
                        </div>

                        <div className="flex gap-3 p-3 flex-wrap pr-4">
                            <input
                                type="text"
                                value={tagFilter}
                                onChange={(e) => setTagFilter(e.target.value)}
                                placeholder="Tags (comma separated)"
                                className="flex h-8 shrink-0 items-center justify-center rounded-lg bg-(--color-bg-button) px-3 text-(--color-text) text-sm"
                            />
                            <input
                                type="text"
                                value={groupFilter}
                                onChange={(e) => setGroupFilter(e.target.value)}
                                placeholder="Group name"
                                className="flex h-8 shrink-0 items-center justify-center rounded-lg bg-(--color-bg-button) px-3 text-(--color-text) text-sm"
                            />
                            <input
                                type="text"
                                value={ownerFilter}
                                onChange={(e) => setOwnerFilter(e.target.value)}
                                placeholder="Shared by"
                                className="flex h-8 shrink-0 items-center justify-center rounded-lg bg-(--color-bg-button) px-3 text-(--color-text) text-sm"
                            />
                            <input
                                type="text"
                                value={courseFilter}
                                onChange={(e) => setCourseFilter(e.target.value)}
                                placeholder="Course ID"
                                className="flex h-8 shrink-0 items-center justify-center rounded-lg bg-(--color-bg-button) px-3 text-(--color-text) text-sm"
                            />
                            <input
                                type="text"
                                value={projectFilter}
                                onChange={(e) => setProjectFilter(e.target.value)}
                                placeholder="Project ID"
                                className="flex h-8 shrink-0 items-center justify-center rounded-lg bg-(--color-bg-button) px-3 text-(--color-text) text-sm"
                            />
                        </div>

                        {loading && (
                            <div className="px-4 text-(--color-text-muted) text-sm">Loading shared files...</div>
                        )}
                        {error && (
                            <div className="px-4 text-red-500 text-sm">{error}</div>
                        )}

                        <div className="px-4 py-3 @container">
                            <div className="flex overflow-hidden rounded-lg border border-(--color-border) bg-(--color-bg)">
                                <table className="flex-1">
                                    <thead>
                                        <tr className="bg-(--color-bg)">
                                            <th className="table-shared-column-120 px-4 py-3 text-left text-(--color-text) w-[300px] text-sm font-medium leading-normal">
                                                Name
                                            </th>
                                            <th className="table-shared-column-300 px-4 py-3 text-left text-(--color-text) w-[220px] text-sm font-medium leading-normal">
                                                Type
                                            </th>
                                            <th className="table-shared-column-240 px-4 py-3 text-left text-(--color-text) w-[220px] text-sm font-medium leading-normal">
                                                Shared By
                                            </th>
                                            <th className="table-shared-column-360 px-4 py-3 text-left text-(--color-text) w-[220px] text-sm font-medium leading-normal">
                                                Group
                                            </th>
                                            <th className="table-shared-column-420 px-4 py-3 text-left text-(--color-text) w-[220px] text-sm font-medium leading-normal">
                                                Tags
                                            </th>
                                            <th className="table-shared-column-480 px-4 py-3 text-left text-(--color-text) w-[220px] text-sm font-medium leading-normal">
                                                Course
                                            </th>
                                            <th className="table-shared-column-660 px-4 py-3 text-left text-(--color-text) w-[180px] text-sm font-medium leading-normal">
                                                Project
                                            </th>
                                            <th className="table-shared-column-720 px-4 py-3 text-left text-(--color-text) w-[180px] text-sm font-medium leading-normal">
                                                Size
                                            </th>
                                            <th className="table-shared-column-780 px-4 py-3 text-left text-(--color-text) w-[180px] text-sm font-medium leading-normal">
                                                Shared On
                                            </th>
                                            <th className="table-shared-column-840 px-4 py-3 text-left w-60 text-(--color-text-muted) text-sm font-medium leading-normal">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sortedFiles.map((file) => (
                                            <tr key={file.id} className="border-t border-t-[#cfdbe7]">
                                                <td className="table-shared-column-120 h-[72px] px-4 py-2 w-[300px] text-(--color-text) text-sm font-normal leading-normal">
                                                    {file.filename}
                                                </td>
                                                <td className="table-shared-column-300 h-[72px] px-4 py-2 w-[220px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.mime_type || '—'}
                                                </td>
                                                <td className="table-shared-column-240 h-[72px] px-4 py-2 w-[220px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.owner_name || file.owner_email || '—'}
                                                </td>
                                                <td className="table-shared-column-360 h-[72px] px-4 py-2 w-[220px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.group_name || '—'}
                                                </td>
                                                <td className="table-shared-column-420 h-[72px] px-4 py-2 w-[220px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {(file.tags || []).join(', ') || '—'}
                                                </td>
                                                <td className="table-shared-column-480 h-[72px] px-4 py-2 w-[220px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.course_id || '—'}
                                                </td>
                                                <td className="table-shared-column-660 h-[72px] px-4 py-2 w-[180px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.project_id || '—'}
                                                </td>
                                                <td className="table-shared-column-720 h-[72px] px-4 py-2 w-[180px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {formatBytes(file.size_bytes)}
                                                </td>
                                                <td className="table-shared-column-780 h-[72px] px-4 py-2 w-[180px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {formatDate(file.updated_at)}
                                                </td>
                                                <td className="table-shared-column-840 h-[72px] px-4 py-2 w-60 text-(--color-text-muted) text-sm font-bold leading-normal tracking-[0.015em]">
                                                    <button
                                                        onClick={() => (window.location.href = `/api/files/${file.id}`)}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        Download
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <style>
                                {`
                                    @container(max-width:120px){.table-shared-column-120{display: none;}}
                                    @container(max-width:300px){.table-shared-column-300{display: none;}}
                                    @container(max-width:240px){.table-shared-column-240{display: none;}}
                                    @container(max-width:360px){.table-shared-column-360{display: none;}}
                                    @container(max-width:420px){.table-shared-column-420{display: none;}}
                                    @container(max-width:480px){.table-shared-column-480{display: none;}}
                                    @container(max-width:660px){.table-shared-column-660{display: none;}}
                                    @container(max-width:720px){.table-shared-column-720{display: none;}}
                                    @container(max-width:780px){.table-shared-column-780{display: none;}}
                                    @container(max-width:840px){.table-shared-column-840{display: none;}}
                                `}
                            </style>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
