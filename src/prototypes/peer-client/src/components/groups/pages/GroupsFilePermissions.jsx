import { FilePermissionsPanel } from "../../groups/FilePermissionsPanel";

export default function GroupsFilePermissions({
    selectedGroup,
    activeFilePermissionFile,
    groupCapabilitiesByGroup,
    previousView,
    setView,
    roleOptions,
    buildMemberOptions,
    loadRoleDefaults,
    setStatusMessage,
}) {
    if (!selectedGroup || !activeFilePermissionFile) {
        return (
            <div className="flex flex-col gap-8">
                 <div className="flex flex-col border-b border-(--color-border) pb-8">
                     <h1 className="text-4xl md:text-6xl font-light tracking-tighter text-(--color-text-strong) leading-[0.9] mb-4">
                        File Permissions
                    </h1>
                     <p className="text-sm text-(--color-text-muted) max-w-2xl font-light">
                        Select a file from the group to manage.
                    </p>
                </div>
                 <button
                    type="button"
                    onClick={() => setView("detail")}
                    className="w-fit flex items-center justify-center h-10 px-4 border border-(--color-border-strong) text-(--color-text-strong) text-xs font-bold uppercase tracking-wider hover:bg-(--color-bg-subtle) transition-colors rounded-sm"
                >
                    Back to group
                </button>
            </div>
        );
    }

    const capabilities = groupCapabilitiesByGroup[selectedGroup.id] || {};
    const canManageMembers = Boolean(capabilities.can_manage_members) || selectedGroup.role === "leader";
    const memberOptions = buildMemberOptions(selectedGroup.id);
    const fallbackView = previousView && previousView !== "file-permissions" ? previousView : "detail";

    if (!canManageMembers) {
        return (
            <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-6 mb-8 text-sm font-mono rounded-sm">
                ERROR: Access denied. You do not currently have permission to manage file permissions.
                 <button
                    type="button"
                    onClick={() => setView(fallbackView)}
                    className="mt-4 flex items-center justify-center h-8 px-3 border border-red-500/40 text-red-500 text-xs font-bold uppercase tracking-wider hover:bg-red-500/10 transition-colors rounded-sm"
                >
                    Back to group
                </button>
            </div>
        );
    }

    return (
        <FilePermissionsPanel
            file={activeFilePermissionFile}
            groupId={selectedGroup.id}
            roleOptions={roleOptions}
            memberOptions={memberOptions}
            getRoleDefaults={loadRoleDefaults}
            onBack={() => setView(fallbackView)}
            onStatus={setStatusMessage}
        />
    );
}