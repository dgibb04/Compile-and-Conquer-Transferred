import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api/client';
import { fetchMyGroups } from '../../api/groups';
import { publishPeerInventoryNow } from '../../api/peerFileService';
import { downloadFileHybrid, listMyFilesHybrid, updateFileMetadataHybrid } from '../../services/hybridFileService';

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

const hasLocalBridge = () =>
    typeof window !== 'undefined' &&
    !!window.ccLocal;

const hasLocalDbBridge = () =>
    typeof window !== 'undefined' &&
    !!window.ccLocal?.db;

const hasFolderPicker = () =>
    typeof window !== 'undefined' &&
    !!window.ccLocal?.system &&
    typeof window.ccLocal.system.pickWatchFolder === 'function';

const hasRescan = () =>
    typeof window !== 'undefined' &&
    !!window.ccLocal?.system &&
    typeof window.ccLocal.system.rescanWatchFolder === 'function';

const getFolderFromPath = (relativePath) => {
    if (!relativePath || !relativePath.includes('/')) return '';
    return relativePath.split('/').slice(0, -1).join('/');
};

const toFolderLabel = (folderPath) => folderPath || '(root)';

const getFolderAncestors = (folderPath = '') => {
    const normalized = String(folderPath || '').replaceAll('\\', '/');
    if (!normalized) return [''];
    const parts = normalized.split('/').filter(Boolean);
    const ancestors = [];
    for (let i = parts.length; i >= 0; i -= 1) {
        ancestors.push(parts.slice(0, i).join('/'));
    }
    return ancestors;
};

const resolveFolderRule = (folderPath, rules = []) => {
    const ancestors = getFolderAncestors(folderPath);
    for (const candidate of ancestors) {
        const rule = rules.find((item) => {
            if (item.target_type !== 'folder') return false;
            if (item.target_path !== candidate) return false;
            if (candidate === folderPath) return true;
            return !!item.include_children;
        });
        if (rule) return rule;
    }
    return null;
};

export default function MyFilesPage() {
    const [searchTerm, setSearchTerm] = useState('');
    const [tagFilter, setTagFilter] = useState('');
    const [groupFilter, setGroupFilter] = useState('');
    const [courseFilter, setCourseFilter] = useState('');
    const [projectFilter, setProjectFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [visibilityFilter, setVisibilityFilter] = useState('');
    const [sortBy, setSortBy] = useState('Date');
    const [allFiles, setAllFiles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [sourceMode, setSourceMode] = useState('remote');
    const [watchFolder, setWatchFolder] = useState('');
    const [localFiles, setLocalFiles] = useState([]);
    const [shareRules, setShareRules] = useState([]);
    const [groupOptions, setGroupOptions] = useState([]);
    const [localError, setLocalError] = useState('');
    const [editingFolder, setEditingFolder] = useState(null);
    const [ruleVisibility, setRuleVisibility] = useState('private');
    const [ruleAllGroups, setRuleAllGroups] = useState(true);
    const [ruleGroupIds, setRuleGroupIds] = useState([]);
    const [groupToAdd, setGroupToAdd] = useState('');
    const [localBridgeAvailable, setLocalBridgeAvailable] = useState(false);
    const [localDbAvailable, setLocalDbAvailable] = useState(false);
    const [folderPickerAvailable, setFolderPickerAvailable] = useState(false);
    const [rescanAvailable, setRescanAvailable] = useState(false);
    const [preloadLoaded, setPreloadLoaded] = useState(false);
    const [localPlatform, setLocalPlatform] = useState('none');
    const [tagEditorFile, setTagEditorFile] = useState(null);
    const [tagDraft, setTagDraft] = useState([]);
    const [tagInput, setTagInput] = useState('');
    const [inventoryStatus, setInventoryStatus] = useState('');

    const reloadHybridFiles = async () => {
        setLoading(true);
        setError('');
        try {
            const result = await listMyFilesHybrid();
            setAllFiles(result.files || []);
            setSourceMode(result.source || 'remote');
        } catch (err) {
            console.error('Failed to load files:', err);
            setError(err.message || 'Failed to load files');
        } finally {
            setLoading(false);
        }
    };

    const publishInventoryNow = async () => {
        const peerId =
            typeof window !== 'undefined'
                ? window.localStorage.getItem('cc_peer_id')
                : null;
        if (!peerId) return;

        try {
            const result = await publishPeerInventoryNow(peerId, {
                announceServerFiles: false,
            });
            setInventoryStatus(
                `Broadcasted ${result.announcedLocalCount} local file(s) to peer registry.`
            );
        } catch (err) {
            setInventoryStatus(`Peer broadcast failed: ${err.message || err}`);
        }
    };

    useEffect(() => {
        setLocalBridgeAvailable(hasLocalBridge());
        setLocalDbAvailable(hasLocalDbBridge());
        setFolderPickerAvailable(hasFolderPicker());
        setRescanAvailable(hasRescan());
        setLocalPlatform(window?.ccLocal?.platform || (hasLocalBridge() ? 'electron' : 'none'));
        setPreloadLoaded(typeof window !== 'undefined' && !!window.__ccPreloadLoaded);
        reloadHybridFiles();
    }, []);

    const refreshLocalState = async () => {
        if (!hasLocalDbBridge()) return;
        const [watchResult, localRows, rules] = await Promise.all([
            window.ccLocal.db.getWatchFolder(),
            window.ccLocal.db.listLocalFiles(),
            window.ccLocal.db.listShareRules(),
        ]);
        setWatchFolder(watchResult?.path || '');
        setLocalFiles(localRows || []);
        setShareRules(rules || []);
    };

    useEffect(() => {
        if (!hasLocalDbBridge()) return;

        const loadLocal = async () => {
            setLocalError('');
            try {
                await refreshLocalState();
            } catch (err) {
                setLocalError(err.message || 'Failed to load local file settings');
            }
        };

        const loadGroups = async () => {
            try {
                const response = await fetchMyGroups();
                const groups = Array.isArray(response) ? response : response?.groups || [];
                const normalized = groups
                    .map((group) => ({
                        id: group.id || group.group_id || group.groupId || '',
                        name: group.name || group.group_name || group.groupName || 'Unnamed Group',
                    }))
                    .filter((group) => !!group.id);
                setGroupOptions(normalized);
            } catch {
                setGroupOptions([]);
            }
        };

        loadLocal();
        loadGroups();
    }, []);

    useEffect(() => {
        if (!localDbAvailable) return;
        publishInventoryNow().catch(() => { });
    }, [localDbAvailable]);

    const handlePickWatchFolder = async () => {
        if (!folderPickerAvailable) return;
        setLocalError('');
        try {
            const selected = await window.ccLocal.system.pickWatchFolder();
            if (!selected) return;
            await window.ccLocal.db.setWatchFolder(selected);
            await refreshLocalState();
            await reloadHybridFiles();
            await publishInventoryNow();
            window.dispatchEvent(new CustomEvent('cc:watch-folder-changed', { detail: { path: selected } }));
        } catch (err) {
            setLocalError(err.message || 'Failed to update watch folder');
        }
    };

    const handleRescanFolder = async () => {
        if (!rescanAvailable) return;
        setLocalError('');
        try {
            await window.ccLocal.system.rescanWatchFolder();
            await refreshLocalState();
            await reloadHybridFiles();
            await publishInventoryNow();
            window.dispatchEvent(new CustomEvent('cc:watch-folder-changed'));
        } catch (err) {
            setLocalError(err.message || 'Failed to rescan selected folder');
        }
    };

    const beginEditRule = (folderPath) => {
        const directRule = shareRules.find(
            (rule) => rule.target_type === 'folder' && rule.target_path === folderPath
        );
        const effectiveRule = resolveFolderRule(folderPath, shareRules);
        setEditingFolder(folderPath);
        if (!directRule && !effectiveRule) {
            setRuleVisibility('private');
            setRuleAllGroups(true);
            setRuleGroupIds([]);
            setGroupToAdd('');
            return;
        }

        const seedRule = directRule || effectiveRule;
        setRuleVisibility(seedRule.visibility || 'private');
        setRuleAllGroups(!!seedRule.all_groups);
        setRuleGroupIds(seedRule.groups || []);
        setGroupToAdd('');
    };

    const handleAddGroupToRule = () => {
        if (!groupToAdd) return;
        if (ruleGroupIds.includes(groupToAdd)) return;
        setRuleGroupIds((prev) => [...prev, groupToAdd]);
        setGroupToAdd('');
    };

    const handleRemoveGroupFromRule = (groupId) => {
        setRuleGroupIds((prev) => prev.filter((id) => id !== groupId));
    };

    const saveRule = async () => {
        if (!hasLocalBridge() || editingFolder === null) return;
        try {
            await window.ccLocal.db.upsertShareRule({
                targetPath: editingFolder,
                targetType: 'folder',
                visibility: ruleVisibility,
                allGroups: ruleVisibility === 'group' ? ruleAllGroups : false,
                groupIds: ruleVisibility === 'group' && !ruleAllGroups ? ruleGroupIds : [],
                includeChildren: true,
            });
            await refreshLocalState();
            await publishInventoryNow();
        } catch (err) {
            setLocalError(err.message || 'Failed to save sharing rule');
        }
    };

    const deleteRule = async () => {
        if (!hasLocalBridge() || editingFolder === null) return;
        try {
            await window.ccLocal.db.deleteShareRule(editingFolder);
            await refreshLocalState();
            await publishInventoryNow();
        } catch (err) {
            setLocalError(err.message || 'Failed to remove sharing rule');
        }
    };

    const folderRows = useMemo(() => {
        const folders = new Set(localFiles.map((localFile) => getFolderFromPath(localFile.path)));
        return Array.from(folders).sort((a, b) => a.localeCompare(b));
    }, [localFiles]);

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
        const courseQuery = courseFilter.trim().toLowerCase();
        const projectQuery = projectFilter.trim().toLowerCase();
        const typeQuery = typeFilter.trim().toLowerCase();
        const visibilityQuery = visibilityFilter.trim().toLowerCase();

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
            if (courseQuery && !courseId.includes(courseQuery)) return false;
            if (projectQuery && !projectId.includes(projectQuery)) return false;
            if (typeQuery && !mime.includes(typeQuery)) return false;
            if (visibilityQuery && (file.visibility || '').toLowerCase() !== visibilityQuery) return false;

            return true;
        });
    }, [
        allFiles,
        searchTerm,
        normalizedTagFilters,
        groupFilter,
        courseFilter,
        projectFilter,
        typeFilter,
        visibilityFilter,
    ]);

    const sortedFiles = useMemo(() => {
        const data = [...filteredFiles];
        if (sortBy === 'Name') {
            data.sort((a, b) => (a.filename || '').localeCompare(b.filename || ''));
        } else {
            data.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
        }
        return data;
    }, [filteredFiles, sortBy]);

    const handleDelete = async (fileId) => {
        if (!window.confirm('Delete this file? This cannot be undone.')) return;
        try {
            await api(`/api/files/${fileId}`, { method: 'DELETE' });
            setAllFiles((prev) => prev.filter((file) => file.id !== fileId));
        } catch (err) {
            alert(err.message || 'Failed to delete file');
        }
    };

    const handleDownload = async (file) => {
        try {
            await downloadFileHybrid(file);
        } catch (err) {
            alert(err.message || 'Failed to download file');
        }
    };

    const openTagEditor = (file) => {
        setTagEditorFile(file);
        setTagDraft(Array.isArray(file.tags) ? [...file.tags] : []);
        setTagInput('');
    };

    const addDraftTag = () => {
        const next = tagInput.trim();
        if (!next) return;
        if (tagDraft.some((tag) => tag.toLowerCase() === next.toLowerCase())) {
            setTagInput('');
            return;
        }
        setTagDraft((prev) => [...prev, next]);
        setTagInput('');
    };

    const removeDraftTag = (tagToRemove) => {
        setTagDraft((prev) => prev.filter((tag) => tag !== tagToRemove));
    };

    const saveTags = async () => {
        if (!tagEditorFile) return;
        try {
            await updateFileMetadataHybrid(tagEditorFile, {
                tags: tagDraft,
                courseId: tagEditorFile.course_id || null,
                projectId: tagEditorFile.project_id || null,
                visibility: tagEditorFile.visibility || 'private',
            });
            setAllFiles((prev) =>
                prev.map((file) =>
                    file.id === tagEditorFile.id
                        ? { ...file, tags: [...tagDraft] }
                        : file
                )
            );
            setTagEditorFile(null);
            setTagDraft([]);
            setTagInput('');
        } catch (err) {
            alert(err.message || 'Failed to update tags');
        }
    };

    return (
        <>
            <div className="flex-1 flex flex-col">
                <div className="flex flex-1 justify-center py-12 px-6 lg:px-12">
                    <div className="flex flex-col max-w-7xl w-full flex-1">
                        <div className="flex flex-wrap items-end justify-between gap-8 mb-12 border-b border-(--color-border) pb-8">
                            <h1 className="text-4xl md:text-6xl font-light tracking-tighter text-(--color-text-strong) leading-[0.9]">
                                My Files
                            </h1>
                        </div>
                        {sourceMode !== 'remote' && (
                            <div className="mb-6 px-6 py-4 border border-accent bg-accent/5 text-accent text-sm font-mono uppercase tracking-widest">
                                <span className="mr-2">●</span>
                                Showing local files from {localPlatform === 'web' ? 'browser-local' : 'desktop-local'} storage
                            </div>
                        )}
                        {!localBridgeAvailable ? (
                            <div className="mb-8 border border-(--color-border) bg-(--color-bg-subtle) p-8 rounded-sm">
                                <h3 className="text-xl font-normal text-(--color-text-strong) mb-2">Web Reduced Mode</h3>
                                <p className="text-(--color-text-muted)">
                                    Local bridge is unavailable in this browser/environment.
                                    You can still search, filter, and download server-shared files.
                                </p>
                            </div>
                        ) : (
                            <div className="mb-8 border border-(--color-border) bg-(--color-bg-subtle) p-8 rounded-sm">
                                <div className="flex flex-col md:flex-row justify-between gap-6 mb-6">
                                    <div>
                                        <h3 className="text-xl font-normal text-(--color-text-strong) mb-2">Local Storage Access</h3>
                                        {localDbAvailable ? (
                                            <p className="text-(--color-text-muted) text-sm font-mono">
                                                Watch folder: <span className="text-accent">{watchFolder || 'Not configured'}</span>
                                            </p>
                                        ) : (
                                            <p className="text-red-400 text-sm font-mono">
                                                Local DB bridge unavailable.
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex gap-4">
                                        <button
                                            onClick={handlePickWatchFolder}
                                            disabled={!folderPickerAvailable}
                                            className="px-6 py-3 bg-(--color-bg-inverted) text-(--color-text-inverted) text-[11px] font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-inverted-hover) transition-all"
                                        >
                                            Select Folder
                                        </button>
                                        <button
                                            onClick={handleRescanFolder}
                                            disabled={!rescanAvailable}
                                            className="px-6 py-3 border border-(--color-border-strong) text-(--color-text-strong) text-[11px] font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-hover) transition-all"
                                        >
                                            Rescan
                                        </button>
                                    </div>
                                </div>

                                {localError && (
                                    <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 mb-4 text-sm font-mono">
                                        ERROR: {localError}
                                    </div>
                                )}
                                {inventoryStatus && (
                                    <div className="text-accent text-xs font-mono uppercase tracking-widest mb-4">
                                        {inventoryStatus}
                                    </div>
                                )}

                                {!localBridgeAvailable && (
                                    <p className="text-red-500 text-sm font-mono mt-4">
                                        Electron preload bridge not detected.
                                    </p>
                                )}

                                {localBridgeAvailable && localPlatform === 'electron' && !localDbAvailable && (
                                    <p className="text-red-500 text-sm font-mono mt-4">
                                        Electron bridge loaded but DB APIs are missing.
                                    </p>
                                )}

                                {localDbAvailable && (
                                    <div className="mt-8 border-t border-(--color-border) pt-6">
                                        <h4 className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary) mb-4">
                                            Subfolder Permission Rules
                                        </h4>
                                        <div className="overflow-x-auto border border-(--color-border) rounded-md">
                                            <table className="w-full text-left border-collapse">
                                                <thead className="bg-(--color-bg-muted)">
                                                    <tr className="border-b border-(--color-border-strong)">
                                                        <th className="py-3 pl-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong)">Path</th>
                                                        <th className="py-3 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong)">Current Access</th>
                                                        <th className="py-3 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) text-right">Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {folderRows.map((folderPath) => {
                                                        const rule = resolveFolderRule(folderPath, shareRules);
                                                        const directRule = shareRules.find(
                                                            (item) => item.target_type === 'folder' && item.target_path === folderPath
                                                        );
                                                        const scopeLabel = directRule ? 'Direct' : rule ? 'Inherited' : '';
                                                        const ruleLabel = !rule
                                                            ? 'Private'
                                                            : rule.visibility === 'group'
                                                                ? rule.all_groups
                                                                    ? 'Group (All)'
                                                                    : `Group (${(rule.groups || []).length})`
                                                                : rule.visibility.charAt(0).toUpperCase() + rule.visibility.slice(1);
                                                        return (
                                                            <tr key={folderPath || '(root)'} className="border-b border-(--color-border) hover:bg-(--color-bg-subtle) transition-colors">
                                                                <td className="py-3 pl-4 pr-4 font-mono text-sm text-(--color-text-strong)">{toFolderLabel(folderPath)}</td>
                                                                <td className="py-3 pr-4 text-sm text-(--color-text-muted) font-medium">
                                                                    <span className={`inline-block w-2 h-2 rounded-full mr-2 ${ruleLabel === 'Private' ? 'bg-red-400' : ruleLabel === 'Public' ? 'bg-green-400' : 'bg-blue-400'}`}></span>
                                                                    {ruleLabel}
                                                                    {scopeLabel ? <span className="opacity-50 ml-1 text-xs uppercase tracking-wider">({scopeLabel})</span> : ''}
                                                                </td>
                                                                <td className="py-3 pr-4 text-right">
                                                                    <button
                                                                        onClick={() => beginEditRule(folderPath)}
                                                                        className="text-[10px] font-mono font-bold uppercase tracking-widest text-accent hover:text-(--color-text-strong) transition-colors"
                                                                    >
                                                                        Configure
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                    {folderRows.length === 0 && (
                                                        <tr>
                                                            <td className="py-8 text-center text-(--color-text-tertiary) text-sm font-medium italic" colSpan={3}>
                                                                No local subfolders indexed yet.
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}

                                {localDbAvailable && editingFolder !== null && (
                                    <div className="mt-6 border border-(--color-border) bg-(--color-bg-subtle) p-6 rounded-sm">
                                        <h4 className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary) mb-4">
                                            Configure Policy: <span className="text-accent normal-case font-mono ml-2">{toFolderLabel(editingFolder)}</span>
                                        </h4>
                                        <div className="flex flex-col gap-6">
                                            <div>
                                                <label className="block text-sm text-(--color-text-muted) mb-2 font-light">
                                                    Baseline Visibility
                                                </label>
                                                <select
                                                    value={ruleVisibility}
                                                    onChange={(e) => setRuleVisibility(e.target.value)}
                                                    className="w-full max-w-sm px-4 py-3 border border-(--color-border-strong) bg-(--color-bg) text-(--color-text-strong) rounded-sm focus:ring-1 focus:ring-accent outline-none text-sm"
                                                >
                                                    <option value="private">Private (Only Me)</option>
                                                    <option value="public">Start Seeding (Public)</option>
                                                    <option value="group">Group Restricted</option>
                                                </select>
                                            </div>

                                            {ruleVisibility === 'group' && (
                                                <div className="pl-4 border-l-2 border-(--color-border)">
                                                    <label className="flex items-center gap-3 text-sm text-(--color-text-strong) mb-4 cursor-pointer">
                                                        <div className={`w-5 h-5 flex items-center justify-center border ${ruleAllGroups ? 'bg-accent border-accent' : 'border-(--color-border-strong)'} rounded-sm transition-colors`}>
                                                            {ruleAllGroups && <span className="material-symbols-rounded text-white text-[16px]">check</span>}
                                                        </div>
                                                        <input
                                                            type="checkbox"
                                                            checked={ruleAllGroups}
                                                            onChange={(e) => setRuleAllGroups(e.target.checked)}
                                                            className="sr-only"
                                                        />
                                                        <span>Allow all joined groups</span>
                                                    </label>

                                                    {!ruleAllGroups && (
                                                        <div className="flex flex-col gap-4">
                                                            <div className="flex flex-wrap gap-2">
                                                                <select
                                                                    value={groupToAdd}
                                                                    onChange={(e) => setGroupToAdd(e.target.value)}
                                                                    disabled={groupOptions.length === 0}
                                                                    className="flex-1 min-w-[200px] px-4 py-2 border border-(--color-border-strong) bg-(--color-bg) text-(--color-text-strong) rounded-sm text-sm"
                                                                >
                                                                    <option value="">Select a group...</option>
                                                                    {groupOptions
                                                                        .filter((group) => !ruleGroupIds.includes(group.id))
                                                                        .map((group) => (
                                                                            <option key={group.id} value={group.id}>
                                                                                {group.name}
                                                                            </option>
                                                                        ))}
                                                                </select>
                                                                <button
                                                                    onClick={handleAddGroupToRule}
                                                                    disabled={!groupToAdd}
                                                                    className="px-6 py-2 bg-accent text-white text-[11px] font-bold uppercase tracking-widest rounded-sm hover:bg-accent/80 transition-all disabled:opacity-50"
                                                                >
                                                                    Add
                                                                </button>
                                                            </div>
                                                            {groupOptions.length === 0 && (
                                                                <p className="text-xs text-red-400 font-mono">
                                                                    No groups available. Join a group first.
                                                                </p>
                                                            )}
                                                            <div className="flex flex-wrap gap-2 mt-2">
                                                                {ruleGroupIds.map((groupId) => {
                                                                    const group = groupOptions.find((item) => item.id === groupId);
                                                                    return (
                                                                        <div
                                                                            key={groupId}
                                                                            className="flex items-center gap-2 px-3 py-1 bg-(--color-bg) border border-(--color-border) rounded-sm text-xs text-(--color-text-strong)"
                                                                        >
                                                                            <span>{group?.name || groupId}</span>
                                                                            <button
                                                                                onClick={() => handleRemoveGroupFromRule(groupId)}
                                                                                className="text-(--color-text-muted) hover:text-red-400 ml-2 font-bold"
                                                                            >
                                                                                ×
                                                                            </button>
                                                                        </div>
                                                                    );
                                                                })}
                                                                {ruleGroupIds.length === 0 && (
                                                                    <span className="text-xs text-(--color-text-tertiary) italic">
                                                                        No specific groups whitelisted.
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            <div className="flex flex-wrap gap-4 pt-4 border-t border-(--color-border)">
                                                <button
                                                    onClick={saveRule}
                                                    className="px-8 py-3 bg-(--color-bg-inverted) text-(--color-text-inverted) text-[11px] font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-inverted-hover) transition-all"
                                                >
                                                    Save Changes
                                                </button>
                                                <button
                                                    onClick={deleteRule}
                                                    className="px-8 py-3 border border-red-500/30 text-red-500 hover:bg-red-500/10 text-[11px] font-bold uppercase tracking-widest rounded-sm transition-all"
                                                >
                                                    Revoke Rule
                                                </button>
                                                <button
                                                    onClick={() => setEditingFolder(null)}
                                                    className="px-6 py-3 text-(--color-text-muted) hover:text-(--color-text-strong) text-[11px] font-bold uppercase tracking-widest rounded-sm transition-all ml-auto"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                        
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-8">
                            <div className="flex-1 relative">
                                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-(--color-text-muted)">
                                    <span className="material-symbols-rounded text-[20px]">search</span>
                                </span>
                                <input
                                    type="text"
                                    placeholder="Search files by name, tag, or group..."
                                    className="w-full pl-16 pr-6 py-4 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:ring-1 focus:ring-accent focus:border-accent outline-none text-sm font-mono transition-all placeholder:text-(--color-text-tertiary)"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <button
                                onClick={() => setSortBy(sortBy === 'Date' ? 'Name' : 'Date')}
                                className="shrink-0 px-6 py-3 border border-(--color-border-strong) text-(--color-text-strong) text-[11px] font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-hover) transition-all flex items-center gap-2 w-full sm:w-auto"
                            >
                                <span className="material-symbols-rounded text-[16px]">sort</span>
                                <span>Sort by: {sortBy}</span>
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-4 mb-8">
                            <input
                                type="text"
                                value={tagFilter}
                                onChange={(e) => setTagFilter(e.target.value)}
                                placeholder="Tags..."
                                className="flex-1 min-w-[140px] px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors placeholder:text-(--color-text-tertiary)"
                            />
                            <input
                                type="text"
                                value={groupFilter}
                                onChange={(e) => setGroupFilter(e.target.value)}
                                placeholder="Group..."
                                className="flex-1 min-w-[140px] px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors placeholder:text-(--color-text-tertiary)"
                            />
                            <input
                                type="text"
                                value={courseFilter}
                                onChange={(e) => setCourseFilter(e.target.value)}
                                placeholder="Course ID..."
                                className="flex-1 min-w-[140px] px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors placeholder:text-(--color-text-tertiary)"
                            />
                            <input
                                type="text"
                                value={projectFilter}
                                onChange={(e) => setProjectFilter(e.target.value)}
                                placeholder="Project ID..."
                                className="flex-1 min-w-[140px] px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors placeholder:text-(--color-text-tertiary)"
                            />
                            <input
                                type="text"
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value)}
                                placeholder="MIME type..."
                                className="flex-1 min-w-[140px] px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors placeholder:text-(--color-text-tertiary)"
                            />
                            <select
                                value={visibilityFilter}
                                onChange={(e) => setVisibilityFilter(e.target.value)}
                                className="flex-1 min-w-[140px] px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors"
                            >
                                <option value="">Visibility: All</option>
                                <option value="private">Private</option>
                                <option value="group">Group</option>
                                <option value="public">Public</option>
                            </select>
                        </div>

                        {loading && (
                            <div className="flex justify-center my-12">
                                <span className="relative flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-accent"></span>
                                </span>
                                <span className="ml-3 text-[11px] font-bold uppercase tracking-widest text-(--color-text-muted)">
                                    Indexing Network...
                                </span>
                            </div>
                        )}
                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-6 mb-8 text-sm font-mono rounded-sm">
                                ERROR: {error}
                            </div>
                        )}
                        {tagEditorFile && (
                            <div className="mb-8 border border-(--color-border) bg-(--color-bg) p-6 rounded-sm shadow-sm">
                                <h4 className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary) mb-4">
                                    Edit Metadata: <span className="text-accent normal-case font-mono ml-2">{tagEditorFile.filename}</span>
                                </h4>
                                <div className="flex flex-wrap gap-2 mb-4">
                                    {tagDraft.map((tag) => (
                                        <button
                                            key={tag}
                                            onClick={() => removeDraftTag(tag)}
                                            className="px-3 py-1 bg-(--color-bg-muted) border border-(--color-border) text-(--color-text-muted) text-xs font-mono rounded-full hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/30 transition-all flex items-center gap-2 group"
                                        >
                                            {tag}
                                            <span className="hidden group-hover:inline">×</span>
                                        </button>
                                    ))}
                                    {tagDraft.length === 0 && (
                                        <span className="text-sm text-(--color-text-tertiary) italic">No tags assigned.</span>
                                    )}
                                </div>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="text"
                                        value={tagInput}
                                        onChange={(e) => setTagInput(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                addDraftTag();
                                            }
                                        }}
                                        placeholder="Enter new tag..."
                                        className="flex-1 max-w-sm px-4 py-2 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono"
                                    />
                                    <button
                                        onClick={addDraftTag}
                                        className="px-6 py-2 border border-(--color-border) text-(--color-text-muted) text-[11px] font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-hover) hover:text-(--color-text-strong) transition-all"
                                    >
                                        Add
                                    </button>
                                    <div className="flex-1"></div>
                                    <button
                                        onClick={saveTags}
                                        className="px-6 py-2 bg-accent text-white text-[11px] font-bold uppercase tracking-widest rounded-sm hover:bg-accent/80 transition-all"
                                    >
                                        Save Changes
                                    </button>
                                    <button
                                        onClick={() => setTagEditorFile(null)}
                                        className="px-6 py-2 text-(--color-text-muted) text-[11px] font-bold uppercase tracking-widest hover:text-(--color-text-strong) transition-all"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="overflow-x-auto min-h-[400px] border border-(--color-border) rounded-md">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-(--color-bg-muted)">
                                    <tr className="border-b border-(--color-border-strong)">
                                        <th className="py-4 pl-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) w-[25%]">Name</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) w-[10%]">Type</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) w-[15%]">Owner</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) w-[15%]">Context</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) w-[10%]">Size</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) w-[10%]">Modified</th>
                                        <th className="py-4 pr-4 text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) text-right w-[15%]">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sortedFiles.map((file) => (
                                        <tr key={file.id} className="border-b border-(--color-border) hover:bg-(--color-bg-subtle) transition-colors group">
                                            <td className="py-4 pl-4 pr-4">
                                                <div className="text-sm font-bold text-(--color-text-strong) mb-1 truncate max-w-[250px]">{file.filename}</div>
                                                <div className="flex gap-2">
                                                    {(file.tags || []).map(tag => (
                                                        <span key={tag} className="text-[10px] px-1.5 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-strong) border border-(--color-border-strong)">#{tag}</span>
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="py-4 pr-4 text-xs font-mono text-(--color-text-strong) truncate max-w-[100px]">
                                                {file.mime_type}
                                            </td>
                                            <td className="py-4 pr-4 text-sm text-(--color-text-strong) font-medium truncate max-w-[150px]">
                                                {file.owner_name || file.owner_email || <span className="text-(--color-text-muted) italic">Anonymous</span>}
                                            </td>
                                            <td className="py-4 pr-4">
                                                <div className="flex flex-col gap-1 text-xs text-(--color-text-muted)">
                                                    {file.group_name && <span className="flex items-center gap-1 font-medium text-(--color-text-strong)"><span className="w-1.5 h-1.5 bg-accent rounded-full"></span> {file.group_name}</span>}
                                                    {file.course_id && <span className="font-mono text-[10px] text-(--color-text-strong)">Course: {file.course_id}</span>}
                                                    {file.project_id && <span className="font-mono text-[10px] text-(--color-text-strong)">Proj: {file.project_id}</span>}
                                                    {!file.group_name && !file.course_id && !file.project_id && <span className="text-(--color-text-tertiary)">—</span>}
                                                </div>
                                            </td>
                                            <td className="py-4 pr-4 text-xs font-mono text-(--color-text-strong)">
                                                {formatBytes(file.size_bytes)}
                                            </td>
                                            <td className="py-4 pr-4 text-xs text-(--color-text-strong)">
                                                {formatDate(file.updated_at)}
                                            </td>
                                            <td className="py-4 pr-4 text-right">
                                                <div className="flex justify-end gap-3 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => handleDownload(file)}
                                                        className="text-[20px] text-(--color-text-muted) hover:text-accent transition-colors material-symbols-rounded"
                                                        title="Download"
                                                    >
                                                        download
                                                    </button>
                                                    <button
                                                        onClick={() => openTagEditor(file)}
                                                        className="text-[20px] text-(--color-text-muted) hover:text-accent transition-colors material-symbols-rounded"
                                                        title="Edit Tags"
                                                    >
                                                        edit
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(file.id)}
                                                        disabled={file.isLocal}
                                                        className={`text-[20px] transition-colors material-symbols-rounded ${file.isLocal ? 'text-(--color-border) cursor-not-allowed' : 'text-(--color-text-muted) hover:text-red-500'}`}
                                                        title={file.isLocal ? 'Local File (Cannot Delete)' : 'Delete'}
                                                    >
                                                        delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {sortedFiles.length === 0 && !loading && (
                                        <tr>
                                            <td colSpan={7} className="py-12 text-center">
                                                <p className="text-xl font-normal text-(--color-text-muted) mb-2">No files found.</p>
                                                <p className="text-sm text-(--color-text-tertiary)">Try adjusting your filters or search query.</p>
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