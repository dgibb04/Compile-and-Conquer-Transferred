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
            <div className="flex flex-col gap-4 rounded-lg border border-(--color-border) bg-(--color-bg) p-5 shadow-sm">
                <p className="text-(--color-text) text-lg font-bold">File permissions</p>
                <p className="text-(--color-text-muted) text-sm">Select a file from the group to manage.</p>
                <button
                    type="button"
                    onClick={() => setView("detail")}
                    className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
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
            <div className="flex flex-col gap-4 rounded-lg border border-(--color-border) bg-(--color-bg) p-5 shadow-sm">
                <p className="text-(--color-text) text-lg font-bold">File permissions</p>
                <p className="text-(--color-text-muted) text-sm">
                    Access denied. You do not currently have permission to manage file permissions.
                </p>
                <button
                    type="button"
                    onClick={() => setView(fallbackView)}
                    className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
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