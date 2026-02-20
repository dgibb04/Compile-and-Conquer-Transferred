import { API_BASE_URL } from "../../../api/config";
import { getGroupRolePermissions, getGroupUserPermissions } from "../../../api/groups";

export default function GroupsDetail({
    selectedGroup,
    setView,
    startGroupEditor,
    groupCapabilitiesByGroup,
    membersByGroup,
    editorPeers,
    roleOptions,
    changeMemberRole,
    removeMember,
    inviteEmail,
    setInviteEmail,
    inviteRole,
    setInviteRole,
    inviteMember,
    rolePermissionRole,
    setRolePermissionRole,
    roleOverrideEnabled,
    setRoleOverrideEnabled,
    rolePermissions,
    setRolePermissions,
    applyRolePermissions,
    permissionFields,
    loadRoleDefaults,
    userPermissionTarget,
    setUserPermissionTarget,
    memberOptions,
    userOverrideEnabled,
    setUserOverrideEnabled,
    userPermissions,
    setUserPermissions,
    applyUserPermissions,
    groupFilesByGroup,
    downloadGroupFileServer,
    handleDeleteFile, // This is the local wrapper
    groupLivePeerFilesByGroup,
    groupPeerAvailability,
    downloadGroupFilePeer,
    currentUser,
    transferOwnerTarget,
    setTransferOwnerTarget,
    handleTransferOwnership,
    handleTransferAndLeave,
    handleDeleteGroup,
    handleLeaveGroup,
    setPreviousView,
    setActiveFilePermissionFile,
    loadMembers,
}) {
    if (!selectedGroup) return null;

    const isLeader = selectedGroup.role === "leader";
    const capabilities = groupCapabilitiesByGroup[selectedGroup.id] || {};
    const canManageMembers = Boolean(capabilities.can_manage_members) || isLeader;
    const canInviteMembers = Boolean(capabilities.can_invite) || isLeader;
    const canDeleteFiles = Boolean(capabilities.can_delete_file) || isLeader;
    const canDeleteCurrentGroup = Boolean(capabilities.can_delete_group) || isLeader;
    const memberRecords = membersByGroup[selectedGroup.id] || [];
    const groupFiles = groupFilesByGroup[selectedGroup.id] || [];
    const peerAvailability = groupPeerAvailability[selectedGroup.id] || {};
    const inventoryLivePeerFiles = groupLivePeerFilesByGroup[selectedGroup.id] || [];
    const livePeerFiles = inventoryLivePeerFiles.map((file) => ({
        ...file,
        cardKey: `inventory:${file.id}`,
        peerCount: Number(file.peerCount || (file.peer_id ? 1 : Number(peerAvailability[file.id]?.count || 0))),
    }));
    const membersFallback = selectedGroup.members || [];
    const activeNames = new Set(
        (editorPeers || []).map((p) => (p?.name ? p.name.toString().toLowerCase() : ""))
    );
    const displayMembers =
        memberRecords.length > 0
            ? memberRecords.map((member) => ({
                id: member.id,
                role: member.role || "member",
                display:
                    member.full_name || member.email || member.username || member.id || "Member",
            }))
            : membersFallback.map((name, index) => ({
                id: `fallback-${index}`,
                role: name.toLowerCase().includes("leader") ? "owner" : "member",
                display: name,
            }));

    const canManageFilePermissions = canManageMembers;

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                    <p className="text-(--color-text) text-3xl font-bold leading-tight tracking-tight">
                        {selectedGroup.name}
                    </p>
                    <p className="text-(--color-text-muted) text-base leading-normal max-w-2xl">
                        {selectedGroup.description}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <span className="text-(--color-text-muted) text-xs font-semibold bg-(--color-bg-button) px-3 py-1 rounded-full">
                        {isLeader ? "You are the leader" : "Member access"}
                    </span>
                    <span className="text-(--color-text-muted) text-xs font-semibold bg-(--color-bg-button) px-3 py-1 rounded-full">
                        {selectedGroup.password_protected
                            ? "Password protected"
                            : selectedGroup.is_public
                                ? "Public"
                                : "Private"}
                    </span>
                    <button
                        type="button"
                        onClick={() => setView("list")}
                        className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
                    >
                        Back to Groups
                    </button>
                    <button
                        type="button"
                        onClick={() => startGroupEditor(selectedGroup)}
                        className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
                    >
                        Open Group Editor
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-(--color-text) text-lg font-bold leading-tight">Members</p>
                        <span className="text-(--color-text-muted) text-xs font-semibold bg-(--color-bg-button) px-3 py-1 rounded-full">
                            {displayMembers.length} total
                        </span>
                    </div>
                    <ul className="flex flex-col gap-2">
                        {displayMembers.map((member, index) => (
                            <li
                                key={`${member.id}-${index}`}
                                className={`flex items-center justify-between rounded-lg px-3 py-2 text-(--color-text) ${activeNames.has(member.display.toString().toLowerCase())
                                        ? "bg-(--color-bg-button)"
                                        : "bg-(--color-bg)"
                                    }`}
                            >
                                <div className="flex items-center gap-2">
                                    <span
                                        className={`w-2 h-2 rounded-full ${activeNames.has(member.display.toString().toLowerCase())
                                                ? "bg-green-500"
                                                : "bg-(--color-border)"
                                            }`}
                                    />
                                    <span>{member.display}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-(--color-text-muted) text-xs font-semibold">
                                        {member.role === "owner" ? "Leader" : member.role}
                                    </span>
                                    {canManageMembers && member.role !== "owner" && memberRecords.length > 0 && (
                                        <>
                                            <select
                                                value={member.role}
                                                onChange={(e) => changeMemberRole(member.id, e.target.value)}
                                                className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-2 py-1 text-xs"
                                            >
                                                {roleOptions.map((role) => (
                                                    <option key={role.value} value={role.value}>
                                                        {role.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <button
                                                type="button"
                                                onClick={() => removeMember(member.id)}
                                                className="text-xs text-(--color-text-muted) hover:text-(--color-text)"
                                            >
                                                Remove
                                            </button>
                                        </>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-(--color-text) text-lg font-bold leading-tight">Invitations</p>
                        <span className="text-(--color-text-muted) text-xs font-semibold bg-(--color-bg-button) px-3 py-1 rounded-full">
                            {selectedGroup.invites.length} pending
                        </span>
                    </div>
                    {canInviteMembers ? (
                        <div className="flex flex-col gap-3">
                            <div className="flex flex-col gap-2">
                                <label className="text-(--color-text) text-sm font-semibold">Invite by email</label>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <input
                                        type="email"
                                        value={inviteEmail}
                                        onChange={(e) => setInviteEmail(e.target.value)}
                                        placeholder="student@university.edu"
                                        className="flex-1 rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-4 py-3 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
                                    />
                                    <select
                                        value={inviteRole}
                                        onChange={(e) => setInviteRole(e.target.value)}
                                        className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-3 py-3 text-sm"
                                    >
                                        {roleOptions.map((role) => (
                                            <option key={role.value} value={role.value}>
                                                {role.label}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        onClick={inviteMember}
                                        className="flex items-center justify-center rounded-lg h-12 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
                                    >
                                        Send Invite
                                    </button>
                                </div>
                                <p className="text-(--color-text-muted) text-xs">
                                    Invitees receive an email with a join link and assigned role.
                                </p>
                            </div>
                            <div className="flex flex-col gap-2">
                                {selectedGroup.invites.length === 0 && (
                                    <p className="text-(--color-text-muted) text-sm">No pending invites yet.</p>
                                )}
                                {selectedGroup.invites.map((invite, index) => (
                                    <div
                                        key={invite + index}
                                        className="flex items-center justify-between rounded-lg bg-(--color-bg-button) px-3 py-2 text-(--color-text)"
                                    >
                                        <span>{invite}</span>
                                        <span className="text-(--color-text-muted) text-xs font-semibold">Pending</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <p className="text-(--color-text-muted) text-sm">
                            You do not currently have permission to invite members.
                        </p>
                    )}
                </div>
            </div>

            {canManageMembers && (
                <div className="flex flex-col gap-4 rounded-lg border border-(--color-border) bg-(--color-bg) p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="text-(--color-text) text-lg font-bold leading-tight">Permissions</p>
                        <span className="text-(--color-text-muted) text-xs font-semibold bg-(--color-bg-button) px-3 py-1 rounded-full">
                            Owner control
                        </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-4">
                            <p className="text-(--color-text) text-sm font-semibold">Role defaults</p>
                            <select
                                value={rolePermissionRole}
                                onChange={async (e) => {
                                    const nextRole = e.target.value;
                                    setRolePermissionRole(nextRole);
                                    if (!selectedGroup) return;
                                    try {
                                        if (!roleOverrideEnabled) {
                                            const defaults = await loadRoleDefaults(nextRole);
                                            if (defaults) {
                                                setRolePermissions({
                                                    can_view: defaults.can_view ?? false,
                                                    can_upload: defaults.can_upload ?? false,
                                                    can_overwrite: defaults.can_overwrite ?? false,
                                                    can_delete_file: defaults.can_delete_file ?? false,
                                                    can_manage_members: defaults.can_manage_members ?? false,
                                                    can_invite: defaults.can_invite ?? false,
                                                    can_delete_group: defaults.can_delete_group ?? false,
                                                });
                                            }
                                            return;
                                        }

                                        const data = await getGroupRolePermissions(selectedGroup.id, nextRole);
                                        if (!data) {
                                            setRoleOverrideEnabled(false);
                                            const defaults = await loadRoleDefaults(nextRole);
                                            if (defaults) {
                                                setRolePermissions({
                                                    can_view: defaults.can_view ?? false,
                                                    can_upload: defaults.can_upload ?? false,
                                                    can_overwrite: defaults.can_overwrite ?? false,
                                                    can_delete_file: defaults.can_delete_file ?? false,
                                                    can_manage_members: defaults.can_manage_members ?? false,
                                                    can_invite: defaults.can_invite ?? false,
                                                    can_delete_group: defaults.can_delete_group ?? false,
                                                });
                                            }
                                            return;
                                        }
                                        const allNull = permissionFields.every(
                                            (field) => data[field.key] === null || data[field.key] === undefined
                                        );
                                        setRoleOverrideEnabled(!allNull);
                                        setRolePermissions((prev) => ({
                                            ...prev,
                                            can_view: data.can_view ?? false,
                                            can_upload: data.can_upload ?? false,
                                            can_overwrite: data.can_overwrite ?? false,
                                            can_delete_file: data.can_delete_file ?? false,
                                            can_manage_members: data.can_manage_members ?? false,
                                            can_invite: data.can_invite ?? false,
                                            can_delete_group: data.can_delete_group ?? false,
                                        }));
                                    } catch (err) {
                                        console.error("Failed to load role permissions:", err);
                                    }
                                }}
                                className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-3 py-2 text-sm"
                            >
                                {roleOptions.map((role) => (
                                    <option key={role.value} value={role.value}>
                                        {role.label}
                                    </option>
                                ))}
                            </select>
                            <label className="flex items-center gap-2 text-sm text-(--color-text)">
                                <input
                                    type="checkbox"
                                    checked={!roleOverrideEnabled}
                                    onChange={async (e) => {
                                        const useDefaults = e.target.checked;
                                        setRoleOverrideEnabled(!useDefaults);
                                        if (useDefaults) {
                                            const defaults = await loadRoleDefaults(rolePermissionRole);
                                            if (defaults) {
                                                setRolePermissions({
                                                    can_view: defaults.can_view ?? false,
                                                    can_upload: defaults.can_upload ?? false,
                                                    can_overwrite: defaults.can_overwrite ?? false,
                                                    can_delete_file: defaults.can_delete_file ?? false,
                                                    can_manage_members: defaults.can_manage_members ?? false,
                                                    can_invite: defaults.can_invite ?? false,
                                                    can_delete_group: defaults.can_delete_group ?? false,
                                                });
                                            }
                                        } else if (selectedGroup) {
                                            try {
                                                const data = await getGroupRolePermissions(selectedGroup.id, rolePermissionRole);
                                                if (data) {
                                                    setRolePermissions((prev) => ({
                                                        ...prev,
                                                        can_view: data.can_view ?? false,
                                                        can_upload: data.can_upload ?? false,
                                                        can_overwrite: data.can_overwrite ?? false,
                                                        can_delete_file: data.can_delete_file ?? false,
                                                        can_manage_members: data.can_manage_members ?? false,
                                                        can_invite: data.can_invite ?? false,
                                                        can_delete_group: data.can_delete_group ?? false,
                                                    }));
                                                }
                                            } catch (err) {
                                                console.error("Failed to load role permissions:", err);
                                            }
                                        }
                                    }}
                                />
                                Use role defaults
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {permissionFields.map((field) => (
                                    <label key={field.key} className="flex items-center gap-2 text-sm text-(--color-text)">
                                        <input
                                            type="checkbox"
                                            checked={!!rolePermissions[field.key]}
                                            disabled={!roleOverrideEnabled}
                                            onChange={(e) =>
                                                setRolePermissions((prev) => ({ ...prev, [field.key]: e.target.checked }))
                                            }
                                        />
                                        {field.label}
                                    </label>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={applyRolePermissions}
                                className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
                            >
                                Save role permissions
                            </button>
                        </div>

                        <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-4">
                            <p className="text-(--color-text) text-sm font-semibold">User override</p>
                            <select
                                value={userPermissionTarget}
                                onChange={async (e) => {
                                    const nextTarget = e.target.value;
                                    setUserPermissionTarget(nextTarget);
                                    if (!selectedGroup || !nextTarget) return;
                                    const memberRole =
                                        memberOptions.find((member) => member.value === nextTarget)?.role || "member";
                                    try {
                                        if (!userOverrideEnabled) {
                                            const defaults = await loadRoleDefaults(memberRole);
                                            if (defaults) {
                                                setUserPermissions({
                                                    can_view: defaults.can_view ?? false,
                                                    can_upload: defaults.can_upload ?? false,
                                                    can_overwrite: defaults.can_overwrite ?? false,
                                                    can_delete_file: defaults.can_delete_file ?? false,
                                                    can_manage_members: defaults.can_manage_members ?? false,
                                                    can_invite: defaults.can_invite ?? false,
                                                    can_delete_group: defaults.can_delete_group ?? false,
                                                });
                                            }
                                            return;
                                        }

                                        const data = await getGroupUserPermissions(selectedGroup.id, nextTarget);
                                        if (!data) {
                                            setUserOverrideEnabled(false);
                                            setUserPermissions((prev) => ({
                                                ...prev,
                                                can_view: false,
                                                can_upload: false,
                                                can_overwrite: false,
                                                can_delete_file: false,
                                                can_manage_members: false,
                                                can_invite: false,
                                                can_delete_group: false,
                                            }));
                                            return;
                                        }
                                        const allNull = permissionFields.every(
                                            (field) => data[field.key] === null || data[field.key] === undefined
                                        );
                                        setUserOverrideEnabled(!allNull);
                                        setUserPermissions((prev) => ({
                                            ...prev,
                                            can_view: data.can_view ?? false,
                                            can_upload: data.can_upload ?? false,
                                            can_overwrite: data.can_overwrite ?? false,
                                            can_delete_file: data.can_delete_file ?? false,
                                            can_manage_members: data.can_manage_members ?? false,
                                            can_invite: data.can_invite ?? false,
                                            can_delete_group: data.can_delete_group ?? false,
                                        }));
                                    } catch (err) {
                                        console.error("Failed to load user permissions:", err);
                                    }
                                }}
                                className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-3 py-2 text-sm"
                            >
                                <option value="">Select a member</option>
                                {memberOptions.map((member) => (
                                    <option key={member.value} value={member.value}>
                                        {member.label}
                                    </option>
                                ))}
                            </select>
                            <label className="flex items-center gap-2 text-sm text-(--color-text)">
                                <input
                                    type="checkbox"
                                    checked={!userOverrideEnabled}
                                    onChange={async (e) => {
                                        const useDefaults = e.target.checked;
                                        setUserOverrideEnabled(!useDefaults);
                                        if (!userPermissionTarget) return;
                                        const memberRole =
                                            memberOptions.find((member) => member.value === userPermissionTarget)?.role || "member";
                                        if (useDefaults) {
                                            const defaults = await loadRoleDefaults(memberRole);
                                            if (defaults) {
                                                setUserPermissions({
                                                    can_view: defaults.can_view ?? false,
                                                    can_upload: defaults.can_upload ?? false,
                                                    can_overwrite: defaults.can_overwrite ?? false,
                                                    can_delete_file: defaults.can_delete_file ?? false,
                                                    can_manage_members: defaults.can_manage_members ?? false,
                                                    can_invite: defaults.can_invite ?? false,
                                                    can_delete_group: defaults.can_delete_group ?? false,
                                                });
                                            }
                                        } else if (selectedGroup) {
                                            try {
                                                const data = await getGroupUserPermissions(selectedGroup.id, userPermissionTarget);
                                                if (data) {
                                                    setUserPermissions((prev) => ({
                                                        ...prev,
                                                        can_view: data.can_view ?? false,
                                                        can_upload: data.can_upload ?? false,
                                                        can_overwrite: data.can_overwrite ?? false,
                                                        can_delete_file: data.can_delete_file ?? false,
                                                        can_manage_members: data.can_manage_members ?? false,
                                                        can_invite: data.can_invite ?? false,
                                                        can_delete_group: data.can_delete_group ?? false,
                                                    }));
                                                }
                                            } catch (err) {
                                                console.error("Failed to load user permissions:", err);
                                            }
                                        }
                                    }}
                                />
                                Use role defaults
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {permissionFields.map((field) => (
                                    <label key={field.key} className="flex items-center gap-2 text-sm text-(--color-text)">
                                        <input
                                            type="checkbox"
                                            checked={!!userPermissions[field.key]}
                                            disabled={!userOverrideEnabled}
                                            onChange={(e) =>
                                                setUserPermissions((prev) => ({ ...prev, [field.key]: e.target.checked }))
                                            }
                                        />
                                        {field.label}
                                    </label>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={applyUserPermissions}
                                className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
                            >
                                Save user override
                            </button>
                            <p className="text-(--color-text-muted) text-xs">
                                User overrides take priority over role defaults.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-5 shadow-sm">
                <div className="flex items-center justify-between">
                    <p className="text-(--color-text) text-lg font-bold leading-tight">Group Files</p>
                    <span className="text-(--color-text-muted) text-xs font-semibold bg-(--color-bg-button) px-3 py-1 rounded-full">
                        {groupFiles.length} files
                    </span>
                </div>
                {groupFiles.length === 0 ? (
                    <p className="text-(--color-text-muted) text-sm">No files shared with this group yet.</p>
                ) : (
                    <div className="flex flex-col gap-2">
                        {groupFiles.map((file) => (
                            <div
                                key={file.id}
                                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-(--color-border) bg-(--color-bg-button) px-3 py-2 text-(--color-text)"
                            >
                                <div>
                                    <p className="font-semibold">{file.filename}</p>
                                    <p className="text-(--color-text-muted) text-xs">{file.mime_type}</p>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                                    <a
                                        href={`${API_BASE_URL}/api/files/${file.id}`}
                                        className="text-(--color-accent) text-sm font-semibold hover:underline"
                                    >
                                        Download
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => downloadGroupFileServer(file)}
                                        className="text-xs text-(--color-text-muted) hover:text-(--color-text)"
                                    >
                                        Server
                                    </button>
                                    {canDeleteFiles && (
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteFile(file.id)}
                                            className="text-xs text-(--color-text-muted) hover:text-(--color-text)"
                                        >
                                            Delete
                                        </button>
                                    )}
                                    {canManageFilePermissions && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setPreviousView("detail");
                                                setActiveFilePermissionFile(file);
                                                if (selectedGroup?.id) {
                                                    void loadMembers(selectedGroup.id);
                                                }
                                                setView("file-permissions");
                                            }}
                                            className="flex items-center justify-center rounded-lg h-8 px-3 bg-(--color-bg-button) text-(--color-text) text-xs font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
                                        >
                                            Manage permissions
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-5 shadow-sm">
                <div className="flex items-center justify-between">
                    <p className="text-(--color-text) text-lg font-bold leading-tight">Live Peer Files</p>
                    <span className="text-(--color-text-muted) text-xs font-semibold bg-(--color-bg-button) px-3 py-1 rounded-full">
                        {livePeerFiles.length} available
                    </span>
                </div>
                {livePeerFiles.length === 0 ? (
                    <p className="text-(--color-text-muted) text-sm">
                        No group files currently seeded by live peers.
                    </p>
                ) : (
                    <div className="flex flex-col gap-2">
                        {livePeerFiles.map((file) => (
                            <div
                                key={`live-${file.cardKey || file.id}`}
                                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-(--color-border) bg-(--color-bg-button) px-3 py-2 text-(--color-text)"
                            >
                                <div>
                                    <p className="font-semibold">{file.filename}</p>
                                    <p className="text-(--color-text-muted) text-xs">
                                        {file.peerCount || 0} live peer(s)
                                    </p>
                                    <p className="text-(--color-text-muted) text-xs">
                                        Owner: {file.owner_name || "Unknown"}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => downloadGroupFilePeer(file)}
                                    className="flex items-center justify-center rounded-lg h-8 px-3 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-xs font-semibold hover:bg-(--color-bg-button-primary-hover) transition-colors"
                                >
                                    Download via Peer
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-4 rounded-lg border border-(--color-border) bg-(--color-bg) p-5 shadow-sm">
                <div className="flex items-center justify-between">
                    <p className="text-(--color-text) text-lg font-bold leading-tight">Danger Zone</p>
                </div>
                {isLeader ? (
                    <div className="flex flex-col gap-3">
                        <p className="text-(--color-text-muted) text-sm">
                            Owners must transfer ownership before leaving. Choose a new owner from your members.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <select
                                value={transferOwnerTarget}
                                onChange={(e) => setTransferOwnerTarget(e.target.value)}
                                className="flex-1 rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-3 py-2 text-sm"
                            >
                                <option value="">Select new owner</option>
                                {memberOptions
                                    .filter((member) => member.value !== currentUser?.email)
                                    .map((member) => (
                                        <option key={member.value} value={member.value}>
                                            {member.label}
                                        </option>
                                    ))}
                            </select>
                            <button
                                type="button"
                                onClick={handleTransferOwnership}
                                disabled={!transferOwnerTarget}
                                className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Transfer ownership
                            </button>
                            <button
                                type="button"
                                onClick={handleTransferAndLeave}
                                disabled={!transferOwnerTarget}
                                className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Transfer & leave
                            </button>
                        </div>
                        {canDeleteCurrentGroup && (
                            <button
                                type="button"
                                onClick={handleDeleteGroup}
                                className="flex items-center justify-center rounded-lg h-10 px-4 bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors"
                            >
                                Delete group
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col gap-3">
                        <p className="text-(--color-text-muted) text-sm">
                            Leaving the group removes your access to shared files.
                        </p>
                        <button
                            type="button"
                            onClick={handleLeaveGroup}
                            className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
                        >
                            Leave group
                        </button>
                        {canDeleteCurrentGroup && (
                            <button
                                type="button"
                                onClick={handleDeleteGroup}
                                className="flex items-center justify-center rounded-lg h-10 px-4 bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors"
                            >
                                Delete group
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}