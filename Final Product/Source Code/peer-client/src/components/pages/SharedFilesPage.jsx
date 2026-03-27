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
        <>
            <div className="flex-1 flex flex-col">
                <div className="flex flex-1 justify-center py-12 px-6 lg:px-12">
                    <div className="flex flex-col max-w-6xl w-full flex-1">
                        <div className="flex flex-wrap items-end justify-between gap-8 mb-12 border-b border-(--color-border) pb-8">
                            <h1 className="text-4xl md:text-6xl font-light tracking-tighter text-(--color-text-strong) leading-[0.9]">
                                Shared Files
                            </h1>
                            <div className="text-right">
                                <p className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-muted)">
                                    Files shared with you from groups and collaborators
                                </p>
                            </div>
                        </div>

                        {sourceMode !== 'remote' && (
                            <div className="mb-6 px-6 py-4 border border-accent bg-accent/5 text-accent text-sm font-mono uppercase tracking-widest">
                                <span className="mr-2">●</span>
                                Backend unavailable. Showing local Electron file index.
                            </div>
                        )}
                        
                        <div className="mb-8">
                            <label className="flex items-center gap-3 bg-(--color-bg-subtle) p-4 border border-(--color-border) rounded-sm cursor-pointer hover:border-accent transition-colors group">
                                <div className={`w-5 h-5 flex items-center justify-center border ${enablePublicPeerDiscovery ? 'bg-accent border-accent' : 'border-(--color-border-strong)'} rounded-sm transition-colors`}>
                                    {enablePublicPeerDiscovery && <span className="material-symbols-rounded text-white text-[16px]">check</span>}
                                </div>
                                <input
                                    type="checkbox"
                                    checked={enablePublicPeerDiscovery}
                                    onChange={(e) => setEnablePublicPeerDiscovery(e.target.checked)}
                                    className="sr-only"
                                />
                                <span className="text-sm text-(--color-text-muted) group-hover:text-(--color-text-strong) transition-colors">
                                    Check live peers for public files <span className="opacity-50 text-xs ml-2">(High network usage)</span>
                                </span>
                            </label>
                        </div>

                        <div className="mb-8">
                            <div className="relative">
                                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-(--color-text-muted)">
                                    <span className="material-symbols-rounded text-[20px]">search</span>
                                </span>
                                <input
                                    type="text"
                                    placeholder="Search shared files by name, tags, or owner..."
                                    className="w-full pl-16 pr-6 py-4 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:ring-1 focus:ring-accent focus:border-accent outline-none text-sm font-mono transition-all placeholder:text-(--color-text-tertiary)"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-4 mb-8">
                            <input
                                type="text"
                                value={tagFilter}
                                onChange={(e) => setTagFilter(e.target.value)}
                                placeholder="Tags..."
                                className="flex-1 min-w-[140px] px-4 py-3 border border-(--color-border) bg-transparent text-(--color-text-muted) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors"
                            />
                            <input
                                type="text"
                                value={groupFilter}
                                onChange={(e) => setGroupFilter(e.target.value)}
                                placeholder="Group..."
                                className="flex-1 min-w-[140px] px-4 py-3 border border-(--color-border) bg-transparent text-(--color-text-muted) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors"
                            />
                            <input
                                type="text"
                                value={ownerFilter}
                                onChange={(e) => setOwnerFilter(e.target.value)}
                                placeholder="Shared by..."
                                className="flex-1 min-w-[140px] px-4 py-3 border border-(--color-border) bg-transparent text-(--color-text-muted) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors"
                            />
                            <input
                                type="text"
                                value={courseFilter}
                                onChange={(e) => setCourseFilter(e.target.value)}
                                placeholder="Course ID..."
                                className="flex-1 min-w-[140px] px-4 py-3 border border-(--color-border) bg-transparent text-(--color-text-muted) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors"
                            />
                            <input
                                type="text"
                                value={projectFilter}
                                onChange={(e) => setProjectFilter(e.target.value)}
                                placeholder="Project ID..."
                                className="flex-1 min-w-[140px] px-4 py-3 border border-(--color-border) bg-transparent text-(--color-text-muted) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors"
                            />
                        </div>

                        {loading && (
                            <div className="flex justify-center my-12">
                                <span className="relative flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-accent"></span>
                                </span>
                                <span className="ml-3 text-[11px] font-bold uppercase tracking-widest text-(--color-text-muted)">
                                    Loading shared files...
                                </span>
                            </div>
                        )}
                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-6 mb-8 text-sm font-mono rounded-sm">
                                ERROR: {error}
                            </div>
                        )}

                        <div className="overflow-x-auto min-h-[400px]">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-(--color-border-strong)">
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary) w-[20%]">Name</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary) w-[15%]">Owner</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary) w-[15%]">Context</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary) w-[10%]">Size</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary) w-[10%]">Shared</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary) w-[10%]">Access</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary) w-[10%]">Peers</th>
                                        <th className="py-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary) text-right w-[10%]">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sortedFiles.map((file) => (
                                        <tr key={file.id} className="border-b border-(--color-border) hover:bg-(--color-bg-subtle) transition-colors group">
                                            <td className="py-4 pr-4">
                                                <div className="text-sm font-medium text-(--color-text-strong) mb-1 truncate max-w-[250px]">{file.filename}</div>
                                                <div className="flex gap-2">
                                                    {(file.tags || []).map(tag => (
                                                        <span key={tag} className="text-[10px] px-1.5 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border)">#{tag}</span>
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="py-4 pr-4 text-sm text-(--color-text-muted) font-light truncate max-w-[150px]">
                                                {file.owner_name || file.owner_email || <span className="text-(--color-text-tertiary) italic">Anonymous</span>}
                                            </td>
                                            <td className="py-4 pr-4">
                                                <div className="flex flex-col gap-1 text-xs text-(--color-text-muted)">
                                                    {file.group_name && <span className="flex items-center gap-1"><span className="w-1 h-1 bg-accent rounded-full"></span> {file.group_name}</span>}
                                                    {file.course_id && <span className="font-mono text-[10px] opacity-70">Course: {file.course_id}</span>}
                                                    {file.project_id && <span className="font-mono text-[10px] opacity-70">Proj: {file.project_id}</span>}
                                                    {!file.group_name && !file.course_id && !file.project_id && <span className="text-(--color-text-tertiary)">—</span>}
                                                </div>
                                            </td>
                                            <td className="py-4 pr-4 text-xs font-mono text-(--color-text-muted)">
                                                {formatBytes(file.size_bytes)}
                                            </td>
                                            <td className="py-4 pr-4 text-xs text-(--color-text-muted)">
                                                {formatDate(file.updated_at)}
                                            </td>
                                            <td className="py-4 pr-4 text-xs font-mono text-(--color-text-muted)">
                                                {file.accessLabel || '—'}
                                            </td>
                                            <td className="py-4 pr-4 text-xs font-mono">
                                                <span className={`${(file.peerCount || 0) > 0 ? 'text-green-400' : 'text-(--color-text-tertiary)'}`}>
                                                    ● {file.peerStatus || '—'}
                                                </span>
                                            </td>
                                            <td className="py-4 text-right">
                                                <div className="flex justify-end gap-3 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => handleDownload(file)}
                                                        className="text-[18px] text-(--color-text-muted) hover:text-accent transition-colors material-symbols-rounded"
                                                        title="Smart Download (Auto)"
                                                    >
                                                        cloud_download
                                                    </button>
                                                    <button
                                                        onClick={() => handleServerDownload(file)}
                                                        disabled={!!file.peer_only}
                                                        className={`text-[18px] transition-colors material-symbols-rounded ${file.peer_only ? 'text-(--color-border) cursor-not-allowed' : 'text-(--color-text-muted) hover:text-accent'}`}
                                                        title="Force Server Download"
                                                    >
                                                        dns
                                                    </button>
                                                    <button
                                                        onClick={() => handlePeerDownload(file)}
                                                        disabled={file.peer_only ? !file.peer_id : !!file.isLocal}
                                                        className={`text-[18px] transition-colors material-symbols-rounded ${file.peer_only && !file.peer_id ? 'text-(--color-border) cursor-not-allowed' : 'text-(--color-text-muted) hover:text-accent'}`}
                                                        title="Force Peer Download"
                                                    >
                                                        hub
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {sortedFiles.length === 0 && !loading && (
                                        <tr>
                                            <td colSpan={8} className="py-12 text-center">
                                                <p className="text-xl font-light text-(--color-text-muted) mb-2">No shared files found.</p>
                                                <p className="text-sm text-(--color-text-tertiary)">Check your group memberships or search public indices.</p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
