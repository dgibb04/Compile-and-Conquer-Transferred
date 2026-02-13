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
        publishInventoryNow().catch(() => {});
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
        <div
            className="relative flex h-auto min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) group/design-root overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="layout-container flex h-full grow flex-col">
                <div className="px-40 flex flex-1 justify-center py-5">
                    <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
                        <div className="flex flex-wrap justify-between gap-3 p-4">
                            <p className="text-(--color-text) tracking-light text-[32px] font-bold leading-tight min-w-72">My Files</p>
                            <button
                                onClick={() => setSortBy(sortBy === 'Date' ? 'Name' : 'Date')}
                                className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-8 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-medium leading-normal"
                            >
                                <span className="truncate">Sort by: {sortBy}</span>
                            </button>
                        </div>
                        {sourceMode !== 'remote' && (
                            <div className="px-4 pb-2 text-(--color-text-muted) text-sm">
                                Showing local files from {localPlatform === 'web' ? 'browser-local' : 'desktop-local'} storage.
                            </div>
                        )}
                        {!localBridgeAvailable ? (
                            <div className="px-4 pb-4">
                                <div className="rounded-lg border border-(--color-border) bg-(--color-bg-button) p-4">
                                    <p className="text-(--color-text) text-base font-semibold">Web Reduced Mode</p>
                                    <p className="pt-1 text-(--color-text-muted) text-sm">
                                        Local bridge is unavailable in this browser/environment.
                                        You can still search, filter, and download server-shared files.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="px-4 pb-4">
                                <div className="rounded-lg border border-(--color-border) bg-(--color-bg-button) p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <p className="text-(--color-text) text-base font-semibold">Local Storage Access Control</p>
                                            {localDbAvailable ? (
                                                <p className="text-(--color-text-muted) text-sm">
                                                    Watch folder: <span className="font-mono">{watchFolder || 'Not configured'}</span>
                                                </p>
                                            ) : (
                                                <p className="text-(--color-text-muted) text-sm">
                                                    Local DB bridge is unavailable in this renderer process.
                                                </p>
                                            )}
                                        </div>
                                        <button
                                            onClick={handlePickWatchFolder}
                                            disabled={!folderPickerAvailable}
                                            className="rounded-lg bg-(--color-bg-button-primary) px-3 py-2 text-sm font-medium text-(--color-text-on-primary)"
                                        >
                                            Select Folder
                                        </button>
                                        <button
                                            onClick={handleRescanFolder}
                                            disabled={!rescanAvailable}
                                            className="rounded-lg bg-(--color-bg-button) px-3 py-2 text-sm font-medium text-(--color-text)"
                                        >
                                            Rescan
                                        </button>
                                    </div>

                                    {localError && (
                                        <p className="pt-3 text-sm text-red-500">{localError}</p>
                                    )}
                                    {inventoryStatus && (
                                        <p className="pt-2 text-xs text-(--color-text-muted)">{inventoryStatus}</p>
                                    )}

                                    {!localBridgeAvailable && (
                                        <p className="pt-3 text-sm text-red-500">
                                            Electron preload bridge not detected (`window.ccLocal` missing).
                                            {preloadLoaded
                                                ? ' Preload loaded, but ccLocal was not exposed.'
                                                : ' Preload may not have loaded in this window.'}
                                        </p>
                                    )}

                                    {localBridgeAvailable && localPlatform === 'electron' && !localDbAvailable && (
                                        <p className="pt-3 text-sm text-red-500">
                                            Electron bridge loaded but DB APIs are missing (`window.ccLocal.db`).
                                        </p>
                                    )}

                                    {localDbAvailable && (
                                    <div className="pt-4">
                                        <p className="pb-2 text-(--color-text) text-sm font-medium">Subfolder Access Rules</p>
                                        <div className="max-h-48 overflow-auto rounded border border-(--color-border)">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-(--color-bg)">
                                                    <tr>
                                                        <th className="px-3 py-2 text-(--color-text)">Folder</th>
                                                        <th className="px-3 py-2 text-(--color-text)">Current Access</th>
                                                        <th className="px-3 py-2 text-(--color-text)">Rule</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {folderRows.map((folderPath) => {
                                                        const rule = resolveFolderRule(folderPath, shareRules);
                                                        const directRule = shareRules.find(
                                                            (item) => item.target_type === 'folder' && item.target_path === folderPath
                                                        );
                                                        const scopeLabel = directRule ? 'direct' : rule ? 'inherited' : '';
                                                        const ruleLabel = !rule
                                                            ? 'private'
                                                            : rule.visibility === 'group'
                                                            ? rule.all_groups
                                                                ? 'group: all groups'
                                                                : `group: ${(rule.groups || []).length} selected`
                                                            : rule.visibility;
                                                        return (
                                                            <tr key={folderPath || '(root)'} className="border-t border-(--color-border)">
                                                                <td className="px-3 py-2 text-(--color-text-muted)">{toFolderLabel(folderPath)}</td>
                                                                <td className="px-3 py-2 text-(--color-text-muted)">
                                                                    {ruleLabel}
                                                                    {scopeLabel ? ` (${scopeLabel})` : ''}
                                                                </td>
                                                                <td className="px-3 py-2">
                                                                    <button
                                                                        onClick={() => beginEditRule(folderPath)}
                                                                        className="text-(--color-text) underline"
                                                                    >
                                                                        Configure
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                    {folderRows.length === 0 && (
                                                        <tr>
                                                            <td className="px-3 py-2 text-(--color-text-muted)" colSpan={3}>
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
                                        <div className="mt-4 rounded border border-(--color-border) bg-(--color-bg) p-3">
                                            <p className="text-(--color-text) text-sm font-medium">
                                                Configure access for subfolder <span className="font-mono">{toFolderLabel(editingFolder)}</span>
                                            </p>
                                            <div className="mt-3 flex flex-wrap gap-3">
                                                <label className="text-sm text-(--color-text-muted)">
                                                    Baseline access
                                                    <select
                                                        value={ruleVisibility}
                                                        onChange={(e) => setRuleVisibility(e.target.value)}
                                                        className="ml-2 rounded bg-(--color-bg-button) px-2 py-1 text-(--color-text)"
                                                    >
                                                        <option value="private">Private (nobody)</option>
                                                        <option value="public">Public (any live user)</option>
                                                        <option value="group">Group based</option>
                                                    </select>
                                                </label>
                                            </div>

                                            {ruleVisibility === 'group' && (
                                                <div className="mt-3 flex flex-col gap-2">
                                                    <label className="text-sm text-(--color-text-muted)">
                                                        <input
                                                            type="checkbox"
                                                            checked={ruleAllGroups}
                                                            onChange={(e) => setRuleAllGroups(e.target.checked)}
                                                            className="mr-2"
                                                        />
                                                        Allow all groups
                                                    </label>
                                                    {!ruleAllGroups && (
                                                        <div className="flex flex-col gap-2">
                                                            <div className="flex items-center gap-2">
                                                                <select
                                                                    value={groupToAdd}
                                                                    onChange={(e) => setGroupToAdd(e.target.value)}
                                                                    disabled={groupOptions.length === 0}
                                                                    className="rounded bg-(--color-bg-button) px-2 py-1 text-(--color-text)"
                                                                >
                                                                    <option value="">Select group</option>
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
                                                                    className="rounded bg-(--color-bg-button-primary) px-3 py-1 text-sm font-medium text-(--color-text-on-primary)"
                                                                >
                                                                    Add Group
                                                                </button>
                                                            </div>
                                                            {groupOptions.length === 0 && (
                                                                <span className="text-xs text-(--color-text-muted)">
                                                                    You are not currently in any groups.
                                                                </span>
                                                            )}
                                                            <div className="flex flex-wrap gap-2">
                                                                {ruleGroupIds.map((groupId) => {
                                                                    const group = groupOptions.find((item) => item.id === groupId);
                                                                    return (
                                                                        <div
                                                                            key={groupId}
                                                                            className="flex items-center gap-2 rounded bg-(--color-bg-button) px-2 py-1 text-sm text-(--color-text)"
                                                                        >
                                                                            <span>{group?.name || groupId}</span>
                                                                            <button
                                                                                onClick={() => handleRemoveGroupFromRule(groupId)}
                                                                                className="text-(--color-text-muted)"
                                                                            >
                                                                                Remove
                                                                            </button>
                                                                        </div>
                                                                    );
                                                                })}
                                                                {ruleGroupIds.length === 0 && (
                                                                    <span className="text-sm text-(--color-text-muted)">
                                                                        No groups selected.
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            <div className="mt-3 flex gap-3">
                                                <button
                                                    onClick={saveRule}
                                                    className="rounded bg-(--color-bg-button-primary) px-3 py-2 text-sm font-medium text-(--color-text-on-primary)"
                                                >
                                                    Save Rule
                                                </button>
                                                <button
                                                    onClick={deleteRule}
                                                    className="rounded bg-(--color-bg-button) px-3 py-2 text-sm font-medium text-(--color-text)"
                                                >
                                                    Remove Rule
                                                </button>
                                                <button
                                                    onClick={() => setEditingFolder(null)}
                                                    className="rounded bg-(--color-bg-button) px-3 py-2 text-sm font-medium text-(--color-text)"
                                                >
                                                    Close
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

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
                                        placeholder="Search files by name, tag, or group"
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
                            <input
                                type="text"
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value)}
                                placeholder="MIME type"
                                className="flex h-8 shrink-0 items-center justify-center rounded-lg bg-(--color-bg-button) px-3 text-(--color-text) text-sm"
                            />
                            <select
                                value={visibilityFilter}
                                onChange={(e) => setVisibilityFilter(e.target.value)}
                                className="flex h-8 shrink-0 items-center justify-center rounded-lg bg-(--color-bg-button) px-3 text-(--color-text) text-sm"
                            >
                                <option value="">Visibility</option>
                                <option value="private">Private</option>
                                <option value="group">Group</option>
                                <option value="public">Public</option>
                            </select>
                        </div>

                        {loading && (
                            <div className="px-4 text-(--color-text-muted) text-sm">Loading files...</div>
                        )}
                        {error && (
                            <div className="px-4 text-red-500 text-sm">{error}</div>
                        )}
                        {tagEditorFile && (
                            <div className="mx-4 mb-3 rounded-lg border border-(--color-border) bg-(--color-bg-button) p-3">
                                <p className="text-(--color-text) text-sm font-semibold">
                                    Edit tags for <span className="font-medium">{tagEditorFile.filename}</span>
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {tagDraft.map((tag) => (
                                        <button
                                            key={tag}
                                            onClick={() => removeDraftTag(tag)}
                                            className="rounded bg-(--color-bg) px-2 py-1 text-xs text-(--color-text)"
                                        >
                                            {tag} ×
                                        </button>
                                    ))}
                                    {tagDraft.length === 0 && (
                                        <span className="text-xs text-(--color-text-muted)">No tags yet.</span>
                                    )}
                                </div>
                                <div className="mt-2 flex items-center gap-2">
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
                                        placeholder="Add tag"
                                        className="rounded bg-(--color-bg) px-2 py-1 text-sm text-(--color-text)"
                                    />
                                    <button
                                        onClick={addDraftTag}
                                        className="rounded bg-(--color-bg-button-primary) px-3 py-1 text-sm font-medium text-(--color-text-on-primary)"
                                    >
                                        Add
                                    </button>
                                    <button
                                        onClick={saveTags}
                                        className="rounded bg-(--color-bg-button-primary) px-3 py-1 text-sm font-medium text-(--color-text-on-primary)"
                                    >
                                        Save Tags
                                    </button>
                                    <button
                                        onClick={() => setTagEditorFile(null)}
                                        className="rounded bg-(--color-bg) px-3 py-1 text-sm text-(--color-text)"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="px-4 py-3 @container">
                            <div className="flex overflow-x-auto rounded-lg border border-(--color-border) bg-(--color-bg)">
                                <table className="flex-1">
                                    <thead>
                                        <tr className="bg-(--color-bg)">
                            <th className="table-myfiles-column-120 px-4 py-3 text-left text-(--color-text) w-[300px] text-sm font-medium leading-normal">
                                Name
                            </th>
                            <th className="table-myfiles-column-240 px-4 py-3 text-left text-(--color-text) w-[220px] text-sm font-medium leading-normal">
                                Type
                            </th>
                            <th className="table-myfiles-column-300 px-4 py-3 text-left text-(--color-text) w-[220px] text-sm font-medium leading-normal">
                                Shared By
                            </th>
                            <th className="table-myfiles-column-360 px-4 py-3 text-left text-(--color-text) w-[220px] text-sm font-medium leading-normal">
                                Tags
                            </th>
                            <th className="table-myfiles-column-480 px-4 py-3 text-left text-(--color-text) w-[220px] text-sm font-medium leading-normal">
                                Group
                            </th>
                            <th className="table-myfiles-column-600 px-4 py-3 text-left text-(--color-text) w-[180px] text-sm font-medium leading-normal">
                                Size
                            </th>
                            <th className="table-myfiles-column-660 px-4 py-3 text-left text-(--color-text) w-[180px] text-sm font-medium leading-normal">
                                Course
                            </th>
                            <th className="table-myfiles-column-720 px-4 py-3 text-left text-(--color-text) w-[180px] text-sm font-medium leading-normal">
                                Project
                            </th>
                            <th className="table-myfiles-column-780 px-4 py-3 text-left text-(--color-text) w-[180px] text-sm font-medium leading-normal">
                                Last Modified
                            </th>
                            <th className="table-myfiles-column-840 px-4 py-3 text-left w-60 text-(--color-text-muted) text-sm font-medium leading-normal">
                                Actions
                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sortedFiles.map((file) => (
                                            <tr key={file.id} className="border-t border-t-[#cfdbe7]">
                                                <td className="table-myfiles-column-120 h-[72px] px-4 py-2 w-[300px] text-(--color-text) text-sm font-normal leading-normal">
                                                    {file.filename}
                                                </td>
                                                <td className="table-myfiles-column-240 h-[72px] px-4 py-2 w-[220px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.mime_type}
                                                </td>
                                                <td className="table-myfiles-column-300 h-[72px] px-4 py-2 w-[220px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.owner_name || file.owner_email || '—'}
                                                </td>
                                                <td className="table-myfiles-column-360 h-[72px] px-4 py-2 w-[220px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {(file.tags || []).join(', ') || '—'}
                                                </td>
                                                <td className="table-myfiles-column-480 h-[72px] px-4 py-2 w-[220px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.group_name || '—'}
                                                </td>
                                                <td className="table-myfiles-column-600 h-[72px] px-4 py-2 w-[180px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {formatBytes(file.size_bytes)}
                                                </td>
                                                <td className="table-myfiles-column-660 h-[72px] px-4 py-2 w-[180px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.course_id || '—'}
                                                </td>
                                                <td className="table-myfiles-column-720 h-[72px] px-4 py-2 w-[180px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {file.project_id || '—'}
                                                </td>
                                                <td className="table-myfiles-column-780 h-[72px] px-4 py-2 w-[180px] text-(--color-text-muted) text-sm font-normal leading-normal">
                                                    {formatDate(file.updated_at)}
                                                </td>
                                                <td className="table-myfiles-column-840 h-[72px] px-4 py-2 w-60 text-(--color-text-muted) text-sm font-bold leading-normal tracking-[0.015em]">
                                                    <button
                                                        onClick={() => handleDownload(file)}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        Download
                                                    </button>
                                                    {' | '}
                                                    <button
                                                        onClick={() => openTagEditor(file)}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        Tags
                                                    </button>
                                                    {' | '}
                                                    <button
                                                        onClick={() => handleDelete(file.id)}
                                                        disabled={file.isLocal}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        {file.isLocal ? 'Local' : 'Delete'}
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
