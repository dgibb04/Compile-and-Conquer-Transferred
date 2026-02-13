import { useEffect, useMemo, useState } from 'react';
import { getPeerAvailabilityBatch, searchPeerInventory } from '../../api/peerFileService';
import {
    downloadFileHybrid,
    downloadFileViaPeerHybrid,
    downloadFileViaServerHybrid,
    listSharedFilesHybrid,
} from '../../services/hybridFileService';
import { useNavigation } from '../../context/NavigationContext';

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
    const { currentUser, currentPeerId } = useNavigation();
    const [searchTerm, setSearchTerm] = useState('');
    const [tagFilter, setTagFilter] = useState('');
    const [groupFilter, setGroupFilter] = useState('');
    const [ownerFilter, setOwnerFilter] = useState('');
    const [courseFilter, setCourseFilter] = useState('');
    const [projectFilter, setProjectFilter] = useState('');
    const [allFiles, setAllFiles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [sourceMode, setSourceMode] = useState('remote');
    const [enablePublicPeerDiscovery, setEnablePublicPeerDiscovery] = useState(() => {
        if (typeof window === 'undefined') return false;
        return window.localStorage.getItem('cc_shared_peer_public_lookup') === 'true';
    });

    useEffect(() => {
        let cancelled = false;
        const fetchFiles = async () => {
            setLoading(true);
            setError('');
            try {
                const [result, inventoryResult] = await Promise.all([
                    listSharedFilesHybrid(),
                    searchPeerInventory({
                        includePublic: enablePublicPeerDiscovery,
                        limit: 300,
                        excludePeerId: currentPeerId || null,
                    }).catch(() => ({ files: [] })),
                ]);
                const files = result.files || [];
                const peerInventory = (inventoryResult.files || [])
                    .filter((entry) => String(entry.user_id || '') !== String(currentUser?.id || ''))
                    .map((entry) => ({
                    id: `peer-share:${entry.peer_id}:${entry.share_id}`,
                    share_id: entry.share_id,
                    peer_id: entry.peer_id,
                    peer_only: true,
                    relative_path: entry.relative_path,
                    filename: entry.filename,
                    mime_type: entry.mime_type || 'application/octet-stream',
                    owner_name: entry.owner_name || 'Peer',
                    owner_email: entry.owner_email || null,
                    group_name: entry.visibility === 'group' ? 'Group scoped' : null,
                    tags: Array.isArray(entry.metadata?.tags) ? entry.metadata.tags : [],
                    course_id: entry.metadata?.course_id || null,
                    project_id: entry.metadata?.project_id || null,
                    size_bytes: entry.size_bytes ?? null,
                    file_hash: entry.file_hash || null,
                    updated_at: entry.updated_at,
                    visibility: entry.visibility || 'public',
                    accessLabel: entry.visibility === 'group' ? 'Group' : 'Public',
                    peerStatus: '1 live peer(s)',
                    peerCount: 1,
                    peerDiscoveryEnabled: true,
                }));

                const inventoryKeys = new Set(
                    peerInventory.map((entry) => `${entry.filename}::${entry.file_hash || entry.relative_path}`)
                );
                const withAccessLabels = files.map((file) => ({
                    ...file,
                    accessLabel:
                        file.visibility === 'group'
                            ? `Group: ${file.group_name || 'Unknown group'}`
                            : file.visibility === 'public'
                            ? 'Public'
                            : file.visibility === 'private'
                            ? 'Private'
                            : 'Unknown',
                    peerStatus: 'unchecked',
                    peerCount: 0,
                    peerDiscoveryEnabled:
                        file.visibility === 'group' ? true : enablePublicPeerDiscovery,
                }));

                const candidates = withAccessLabels.filter(
                    (file) => !file.isLocal && (file.visibility === 'group' || enablePublicPeerDiscovery)
                );
                let availability = {};
                if (candidates.length > 0) {
                    try {
                        const availabilityResponse = await getPeerAvailabilityBatch(
                            candidates.map((file) => file.id),
                            { excludePeerId: currentPeerId || null }
                        );
                        availability = availabilityResponse?.availability || {};
                    } catch {
                        availability = {};
                    }
                }

                const peerEnriched = withAccessLabels.map((file) => {
                    const shouldLookupPeers =
                        !file.isLocal &&
                        (file.visibility === 'group' || enablePublicPeerDiscovery);

                    if (!shouldLookupPeers) {
                        return {
                            ...file,
                            peerStatus:
                                file.visibility === 'public'
                                    ? 'Public peer lookup disabled'
                                    : file.visibility === 'group'
                                    ? 'unchecked'
                                    : 'Not applicable',
                            peerDiscoveryEnabled: false,
                        };
                    }

                    const liveCount = Number(availability[String(file.id)] || 0);
                    return {
                        ...file,
                        peerCount: liveCount,
                        peerStatus: liveCount > 0 ? `${liveCount} live peer(s)` : 'No live peers',
                        peerDiscoveryEnabled: true,
                    };
                });

                const serverOnly = peerEnriched.filter(
                    (file) =>
                        !inventoryKeys.has(`${file.filename}::${file.file_hash || file.id}`)
                );
                if (!cancelled) {
                    setAllFiles([...serverOnly, ...peerInventory]);
                    setSourceMode(result.source || 'remote');
                }
            } catch (err) {
                console.error('Failed to load shared files:', err);
                if (!cancelled) {
                    setError(err.message || 'Failed to load shared files');
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchFiles();

        const interval = window.setInterval(() => {
            if (document.visibilityState !== 'visible') return;
            fetchFiles();
        }, 45000);
        const onFocus = () => fetchFiles();
        const onInventoryPublished = () => {
            if (document.visibilityState !== 'visible') return;
            fetchFiles();
        };
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') fetchFiles();
        };
        window.addEventListener('focus', onFocus);
        window.addEventListener('cc:peer-inventory-published', onInventoryPublished);
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            cancelled = true;
            window.clearInterval(interval);
            window.removeEventListener('focus', onFocus);
            window.removeEventListener('cc:peer-inventory-published', onInventoryPublished);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [enablePublicPeerDiscovery, currentPeerId, currentUser?.id]);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        window.localStorage.setItem(
            'cc_shared_peer_public_lookup',
            enablePublicPeerDiscovery ? 'true' : 'false'
        );
    }, [enablePublicPeerDiscovery]);

    const handleDownload = async (file) => {
        try {
            if (file.peer_only) {
                await downloadFileViaPeerHybrid(file);
                return;
            }
            await downloadFileHybrid(file);
        } catch (err) {
            alert(err.message || 'Failed to download file');
        }
    };

    const handleServerDownload = async (file) => {
        try {
            if (file?.peer_only) {
                throw new Error('Peer-only files cannot be downloaded from the server');
            }
            await downloadFileViaServerHybrid(file);
        } catch (err) {
            alert(err.message || 'Failed to download via server');
        }
    };

    const handlePeerDownload = async (file) => {
        try {
            await downloadFileViaPeerHybrid(file);
        } catch (err) {
            alert(err.message || 'Failed to download via peer');
        }
    };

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
                        {sourceMode !== 'remote' && (
                            <div className="px-4 pb-2 text-(--color-text-muted) text-sm">
                                Backend unavailable. Showing local Electron file index.
                            </div>
                        )}
                        <div className="px-4 pb-2">
                            <label className="inline-flex items-center gap-2 text-sm text-(--color-text-muted)">
                                <input
                                    type="checkbox"
                                    checked={enablePublicPeerDiscovery}
                                    onChange={(e) =>
                                        setEnablePublicPeerDiscovery(e.target.checked)
                                    }
                                />
                                Check live peers for public files (off by default to reduce load)
                            </label>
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
                            <div className="flex overflow-x-auto rounded-lg border border-(--color-border) bg-(--color-bg)">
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
                                            <th className="table-shared-column-840 px-4 py-3 text-left text-(--color-text) w-[220px] text-sm font-medium leading-normal">
                                                Access
                                            </th>
                                            <th className="table-shared-column-900 px-4 py-3 text-left text-(--color-text) w-[220px] text-sm font-medium leading-normal">
                                                Peer Status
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
                                                <td className="table-shared-column-840 h-[72px] px-4 py-2 w-[220px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.accessLabel || '—'}
                                                </td>
                                                <td className="table-shared-column-900 h-[72px] px-4 py-2 w-[220px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.peerStatus || '—'}
                                                </td>
                                                <td className="table-shared-column-840 h-[72px] px-4 py-2 w-60 text-(--color-text-muted) text-sm font-bold leading-normal tracking-[0.015em]">
                                                    <button
                                                        onClick={() => handleDownload(file)}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        Download Auto
                                                    </button>
                                                    {' | '}
                                                    <button
                                                        onClick={() => handleServerDownload(file)}
                                                        disabled={!!file.peer_only}
                                                        className="hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        Server
                                                    </button>
                                                    {' | '}
                                                    <button
                                                        onClick={() => handlePeerDownload(file)}
                                                        disabled={
                                                            file.peer_only
                                                                ? !file.peer_id
                                                                : !!file.isLocal
                                                        }
                                                        className="hover:underline cursor-pointer disabled:opacity-50"
                                                    >
                                                        Peer
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
