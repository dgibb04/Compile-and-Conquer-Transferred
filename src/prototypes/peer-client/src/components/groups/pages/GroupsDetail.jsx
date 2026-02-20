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
        <div className="flex flex-col gap-8">
            <div className="flex flex-wrap items-end justify-between gap-8 mb-4 border-b border-(--color-border) pb-8">
                <div>
                     <h1 className="text-4xl md:text-6xl font-light tracking-tighter text-(--color-text-strong) leading-[0.9] mb-4">
                        {selectedGroup.name}
                    </h1>
                    <p className="text-sm text-(--color-text-muted) max-w-2xl font-light">
                        {selectedGroup.description}
                    </p>
                </div>
                <div className="text-right flex flex-col items-end gap-4">
                    <div className="flex flex-wrap gap-2 justify-end">
                        <span className="px-2 py-1 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                            {isLeader ? "Leader" : "Member"}
                        </span>
                        <span className="px-2 py-1 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                            {selectedGroup.password_protected
                                ? "Password Protected"
                                : selectedGroup.is_public
                                    ? "Public"
                                    : "Private"}
                        </span>
                    </div>
                    <div className="flex gap-3">
                         <button
                            type="button"
                            onClick={() => setView("list")}
                            className="flex items-center justify-center h-10 px-4 border border-(--color-border-strong) text-(--color-text-strong) text-xs font-bold uppercase tracking-wider hover:bg-(--color-bg-subtle) transition-colors rounded-sm"
                        >
                            Back
                        </button>
                        <button
                            type="button"
                            onClick={() => startGroupEditor(selectedGroup)}
                            className="flex items-center justify-center h-10 px-6 bg-accent text-white text-xs font-bold uppercase tracking-wider hover:bg-accent/90 transition-colors rounded-sm"
                        >
                            Open Editor
                        </button>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="flex flex-col gap-6 border border-(--color-border) bg-(--color-bg) p-6 rounded-sm">
                    <div className="flex items-center justify-between pb-4 border-b border-(--color-border)">
                        <h3 className="text-(--color-text-strong) text-lg font-medium leading-tight">Members</h3>
                        <span className="px-2 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                            {displayMembers.length} total
                        </span>
                    </div>
                    <ul className="flex flex-col gap-2">
                        {displayMembers.map((member, index) => (
                            <li
                                key={`${member.id}-${index}`}
                                className={`flex items-center justify-between p-3 border border-transparent rounded-sm transition-colors ${activeNames.has(member.display.toString().toLowerCase())
                                        ? "bg-(--color-bg-subtle) border-(--color-border)"
                                        : "hover:bg-(--color-bg-subtle)"
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span
                                        className={`w-2 h-2 rounded-full ${activeNames.has(member.display.toString().toLowerCase())
                                                ? "bg-green-500"
                                                : "bg-(--color-border-strong)"
                                            }`}
                                    />
                                    <span className="text-sm font-medium text-(--color-text-strong)">{member.display}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-(--color-text-muted) text-[10px] uppercase tracking-wider font-bold">
                                        {member.role === "owner" ? "Leader" : member.role}
                                    </span>
                                    {canManageMembers && member.role !== "owner" && memberRecords.length > 0 && (
                                        <>
                                            <select
                                                value={member.role}
                                                onChange={(e) => changeMemberRole(member.id, e.target.value)}
                                                className="h-6 px-2 text-[10px] border border-(--color-border) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none"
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
                                                className="text-[10px] uppercase tracking-wider font-bold text-red-500 hover:text-red-600 transition-colors"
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

                <div className="flex flex-col gap-6 border border-(--color-border) bg-(--color-bg) p-6 rounded-sm">
                    <div className="flex items-center justify-between pb-4 border-b border-(--color-border)">
                        <h3 className="text-(--color-text-strong) text-lg font-medium leading-tight">Invitations</h3>
                        <span className="px-2 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                            {selectedGroup.invites.length} pending
                        </span>
                    </div>
                    {canInviteMembers ? (
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col gap-2">
                                <label className="text-(--color-text-strong) text-sm font-bold uppercase tracking-wider">Invite by email</label>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <input
                                        type="email"
                                        value={inviteEmail}
                                        onChange={(e) => setInviteEmail(e.target.value)}
                                        placeholder="student@university.edu"
                                        className="flex-1 px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors focus:ring-1 focus:ring-accent placeholder:text-(--color-text-tertiary)"
                                    />
                                    <select
                                        value={inviteRole}
                                        onChange={(e) => setInviteRole(e.target.value)}
                                        className="px-3 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm"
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
                                        className="flex items-center justify-center h-[46px] px-4 bg-accent text-white text-xs font-bold uppercase tracking-wider hover:bg-accent/90 transition-colors rounded-sm"
                                    >
                                        Send Invite
                                    </button>
                                </div>
                                <p className="text-(--color-text-tertiary) text-xs font-mono">
                                    Invitees receive an email with a join link and assigned role.
                                </p>
                            </div>
                            <div className="flex flex-col gap-2">
                                {selectedGroup.invites.length === 0 && (
                                    <p className="text-(--color-text-tertiary) text-sm font-mono italic">No pending invites yet.</p>
                                )}
                                {selectedGroup.invites.map((invite, index) => (
                                    <div
                                        key={invite + index}
                                        className="flex items-center justify-between p-3 border border-(--color-border) bg-(--color-bg-subtle) rounded-sm"
                                    >
                                        <span className="text-sm font-mono text-(--color-text-muted)">{invite}</span>
                                        <span className="text-(--color-text-tertiary) text-[10px] uppercase tracking-wider font-bold">Pending</span>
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
                <div className="flex flex-col gap-6 border border-(--color-border) bg-(--color-bg) p-6 rounded-sm">
                    <div className="flex items-center justify-between pb-4 border-b border-(--color-border)">
                        <h3 className="text-(--color-text-strong) text-lg font-medium leading-tight">Permissions</h3>
                        <span className="px-2 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                            Owner Control
                        </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="flex flex-col gap-4">
                            <h4 className="text-(--color-text-strong) text-sm font-bold uppercase tracking-wider">Role Defaults</h4>
                             <div className="flex flex-col gap-4 border border-(--color-border) bg-(--color-bg-subtle) p-4 rounded-sm">
                                <select
                                    value={rolePermissionRole}
                                    onChange={async (e) => {
                                        // ... existing change handler logic ...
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
                                    className="w-full px-3 py-2 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm transition-colors"
                                >
                                    {roleOptions.map((role) => (
                                        <option key={role.value} value={role.value}>
                                            {role.label}
                                        </option>
                                    ))}
                                </select>
                                <label className="flex items-center gap-2 text-sm text-(--color-text-muted) font-mono cursor-pointer select-none">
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
                                        className="accent-accent"
                                    />
                                    Use role defaults
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                                    {permissionFields.map((field) => (
                                        <label key={field.key} className={`flex items-center gap-2 text-sm font-mono cursor-pointer select-none ${!roleOverrideEnabled ? "text-(--color-text-tertiary)" : "text-(--color-text-muted)"}`}>
                                            <input
                                                type="checkbox"
                                                checked={!!rolePermissions[field.key]}
                                                disabled={!roleOverrideEnabled}
                                                onChange={(e) =>
                                                    setRolePermissions((prev) => ({ ...prev, [field.key]: e.target.checked }))
                                                }
                                                className="accent-accent"
                                            />
                                            {field.label}
                                        </label>
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    onClick={applyRolePermissions}
                                    className="mt-2 flex items-center justify-center h-8 px-4 border border-(--color-border-strong) text-(--color-text-strong) text-[10px] font-bold uppercase tracking-wider hover:bg-(--color-bg-subtle) transition-colors rounded-sm"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col gap-4">
                            <h4 className="text-(--color-text-strong) text-sm font-bold uppercase tracking-wider">User Override</h4>
                             <div className="flex flex-col gap-4 border border-(--color-border) bg-(--color-bg-subtle) p-4 rounded-sm">
                                <select
                                    value={userPermissionTarget}
                                    onChange={async (e) => {
                                        // ... existing logic ...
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
                                    className="w-full px-3 py-2 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm transition-colors"
                                >
                                    <option value="">Select a member</option>
                                    {memberOptions.map((member) => (
                                        <option key={member.value} value={member.value}>
                                            {member.label}
                                        </option>
                                    ))}
                                </select>
                                <label className="flex items-center gap-2 text-sm text-(--color-text-muted) font-mono cursor-pointer select-none">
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
                                        className="accent-accent"
                                    />
                                    Use role defaults
                                </label>
                                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                                    {permissionFields.map((field) => (
                                        <label key={field.key} className={`flex items-center gap-2 text-sm font-mono cursor-pointer select-none ${!userOverrideEnabled ? "text-(--color-text-tertiary)" : "text-(--color-text-muted)"}`}>
                                            <input
                                                type="checkbox"
                                                checked={!!userPermissions[field.key]}
                                                disabled={!userOverrideEnabled}
                                                onChange={(e) =>
                                                    setUserPermissions((prev) => ({ ...prev, [field.key]: e.target.checked }))
                                                }
                                                className="accent-accent"
                                            />
                                            {field.label}
                                        </label>
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    onClick={applyUserPermissions}
                                    className="mt-2 flex items-center justify-center h-8 px-4 border border-(--color-border-strong) text-(--color-text-strong) text-[10px] font-bold uppercase tracking-wider hover:bg-(--color-bg-subtle) transition-colors rounded-sm"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex flex-col gap-6 border border-(--color-border) bg-(--color-bg) p-6 rounded-sm">
                <div className="flex items-center justify-between pb-4 border-b border-(--color-border)">
                    <h3 className="text-(--color-text-strong) text-lg font-medium leading-tight">Group Files</h3>
                    <span className="px-2 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                        {groupFiles.length} files
                    </span>
                </div>
                {groupFiles.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center text-(--color-text-muted)">
                        <p className="text-sm">No files shared with this group yet.</p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-2">
                        {groupFiles.map((file) => (
                            <div
                                key={file.id}
                                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border border-(--color-border) bg-(--color-bg-subtle) p-4 rounded-sm"
                            >
                                <div>
                                    <p className="text-(--color-text-strong) text-sm font-bold truncate max-w-[200px] sm:max-w-none">{file.filename}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                         <span className="text-[10px] font-mono text-(--color-text-muted) uppercase">{file.mime_type}</span>
                                    </div>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                                    <a
                                        href={`${API_BASE_URL}/api/files/${file.id}`}
                                        className="flex items-center justify-center h-8 px-3 border border-(--color-border-strong) text-(--color-text-strong) text-[10px] uppercase tracking-wider font-bold hover:bg-(--color-bg-muted) transition-colors rounded-sm"
                                    >
                                        Download
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => downloadGroupFileServer(file)}
                                        className="h-8 px-3 border border-transparent text-(--color-text-muted) kv-btn-text text-[10px] uppercase tracking-wider font-bold hover:text-(--color-text-strong) transition-colors"
                                    >
                                        Server
                                    </button>
                                    {canDeleteFiles && (
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteFile(file.id)}
                                             className="h-8 px-3 border border-transparent text-red-500 text-[10px] uppercase tracking-wider font-bold hover:text-red-600 transition-colors"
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
                                            className="ml-2 flex items-center justify-center h-8 px-3 border border-(--color-border) text-(--color-text-muted) text-[10px] uppercase tracking-wider font-bold hover:text-(--color-text-strong) hover:border-(--color-border-strong) transition-colors rounded-sm"
                                        >
                                            Permissions
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-6 border border-(--color-border) bg-(--color-bg) p-6 rounded-sm">
                <div className="flex items-center justify-between pb-4 border-b border-(--color-border)">
                    <h3 className="text-(--color-text-strong) text-lg font-medium leading-tight">Live Peer Files</h3>
                    <span className="px-2 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                        {livePeerFiles.length} available
                    </span>
                 </div>
                {livePeerFiles.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center text-(--color-text-muted)">
                         <p className="text-sm">No group files currently seeded by live peers.</p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-2">
                        {livePeerFiles.map((file) => (
                            <div
                                key={`live-${file.cardKey || file.id}`}
                                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border border-(--color-border) bg-(--color-bg-subtle) p-4 rounded-sm"
                            >
                                <div>
                                    <p className="text-(--color-text-strong) text-sm font-bold truncate max-w-[200px] sm:max-w-none">{file.filename}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-[10px] font-mono text-(--color-text-muted) uppercase">{file.peerCount || 0} PEER(S)</span>
                                        <span className="text-[10px] text-(--color-text-tertiary)">•</span>
                                        <span className="text-[10px] font-mono text-(--color-text-muted) uppercase">OWNER: {file.owner_name || "UNKNOWN"}</span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => downloadGroupFilePeer(file)}
                                    className="flex items-center justify-center h-8 px-3 border border-(--color-border-strong) bg-accent/10 border-accent text-accent text-[10px] uppercase tracking-wider font-bold hover:bg-accent hover:text-white transition-colors rounded-sm"
                                >
                                    Download P2P
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-6 border border-red-500/20 bg-red-500/5 p-6 rounded-sm">
                <div className="flex items-center justify-between pb-4 border-b border-red-500/20">
                     <h3 className="text-red-500 text-lg font-bold uppercase tracking-wider leading-tight">Danger Zone</h3>
                </div>
                {isLeader ? (
                    <div className="flex flex-col gap-4">
                        <p className="text-(--color-text-muted) text-sm max-w-xl">
                            Owners must transfer ownership before leaving. Choose a new owner from your members to maintain the group structure.
                        </p>
                        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
                            <select
                                value={transferOwnerTarget}
                                onChange={(e) => setTransferOwnerTarget(e.target.value)}
                                className="flex-1 h-10 px-3 bg-(--color-bg) border border-(--color-border-strong) text-(--color-text-strong) rounded-sm text-sm focus:border-red-500 focus:outline-none"
                            >
                                <option value="">Select new owner...</option>
                                {memberOptions
                                    .filter((member) => member.value !== currentUser?.email)
                                    .map((member) => (
                                        <option key={member.value} value={member.value}>
                                            {member.label}
                                        </option>
                                    ))}
                            </select>
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={handleTransferOwnership}
                                    disabled={!transferOwnerTarget}
                                    className="h-10 px-4 border border-(--color-border-strong) text-(--color-text-strong) text-[10px] font-bold uppercase tracking-wider hover:bg-(--color-bg-subtle) transition-colors disabled:opacity-50 disabled:cursor-not-allowed rounded-sm"
                                >
                                    Transfer Ownership
                                </button>
                                <button
                                    type="button"
                                    onClick={handleTransferAndLeave}
                                    disabled={!transferOwnerTarget}
                                    className="h-10 px-4 border border-red-500 text-red-500 text-[10px] font-bold uppercase tracking-wider hover:bg-red-500 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed rounded-sm"
                                >
                                    Transfer & Leave
                                </button>
                            </div>
                        </div>
                        {canDeleteCurrentGroup && (
                            <div className="pt-4 mt-2 border-t border-red-500/20">
                                <button
                                    type="button"
                                    onClick={handleDeleteGroup}
                                    className="h-10 px-6 bg-red-600 text-white border border-transparent text-[10px] font-bold uppercase tracking-wider hover:bg-red-700 transition-colors rounded-sm"
                                >
                                    Delete Group Permanently
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        <p className="text-(--color-text-muted) text-sm">
                            Leaving the group only removes your access. You can rejoin later if you have an invite or the password (if applicable).
                        </p>
                        <div className="flex gap-3">
                             <button
                                type="button"
                                onClick={handleLeaveGroup}
                                className="h-10 px-6 border border-red-500 text-red-500 text-[10px] font-bold uppercase tracking-wider hover:bg-red-500 hover:text-white transition-colors rounded-sm"
                            >
                                Leave Group
                            </button>
                            {canDeleteCurrentGroup && (
                                <button
                                    type="button"
                                    onClick={handleDeleteGroup}
                                    className="h-10 px-6 bg-red-600 text-white border border-transparent text-[10px] font-bold uppercase tracking-wider hover:bg-red-700 transition-colors rounded-sm"
                                >
                                    Delete Group
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}