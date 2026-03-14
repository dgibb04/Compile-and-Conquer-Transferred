import { useEffect, useState } from "react";
import {
  getGroupFileRolePermissions,
  getGroupFileUserPermissions,
  setGroupFileRolePermissions,
  setGroupFileUserPermissions,
} from "../../api/groups";

const permissionFields = [
  { key: "can_view", label: "View file" },
  { key: "can_overwrite", label: "Overwrite file" },
  { key: "can_delete_file", label: "Delete file" },
];

const emptyPermissions = {
  can_view: false,
  can_overwrite: false,
  can_delete_file: false,
};

export function FilePermissionsPanel({
  file,
  groupId,
  roleOptions,
  memberOptions,
  getRoleDefaults,
  onBack,
  onStatus,
}) {
  const [permissionRole, setPermissionRole] = useState("member");
  const [permissionUser, setPermissionUser] = useState("");
  const [rolePermissions, setRolePermissions] = useState(emptyPermissions);
  const [userPermissions, setUserPermissions] = useState(emptyPermissions);
  const [roleOverrideEnabled, setRoleOverrideEnabled] = useState(true);
  const [userOverrideEnabled, setUserOverrideEnabled] = useState(true);

  const applyRoleDefaults = async (role) => {
    if (!getRoleDefaults) return;
    const defaults = await getRoleDefaults(role);
    if (!defaults) return;
    setRolePermissions({
      can_view: defaults.can_view ?? false,
      can_overwrite: defaults.can_overwrite ?? false,
      can_delete_file: defaults.can_delete_file ?? false,
    });
  };

  const applyUserDefaults = async (role) => {
    if (!getRoleDefaults) return;
    const defaults = await getRoleDefaults(role);
    if (!defaults) return;
    setUserPermissions({
      can_view: defaults.can_view ?? false,
      can_overwrite: defaults.can_overwrite ?? false,
      can_delete_file: defaults.can_delete_file ?? false,
    });
  };

  const loadRolePermissions = async (role) => {
    if (!groupId || !file?.id) return;
    try {
      const data = await getGroupFileRolePermissions(groupId, file.id, role);
      if (!data) {
        setRoleOverrideEnabled(false);
        setRolePermissions(emptyPermissions);
        return;
      }
      const allNull = permissionFields.every(
        (field) => data[field.key] === null || data[field.key] === undefined
      );
      setRoleOverrideEnabled(!allNull);
      setRolePermissions({
        can_view: data.can_view ?? false,
        can_overwrite: data.can_overwrite ?? false,
        can_delete_file: data.can_delete_file ?? false,
      });
    } catch (err) {
      console.error("Failed to load file role permissions:", err);
    }
  };

  const loadUserPermissions = async (email) => {
    if (!groupId || !file?.id || !email) return;
    try {
      const data = await getGroupFileUserPermissions(groupId, file.id, email);
      if (!data) {
        setUserOverrideEnabled(false);
        setUserPermissions(emptyPermissions);
        return;
      }
      const allNull = permissionFields.every(
        (field) => data[field.key] === null || data[field.key] === undefined
      );
      setUserOverrideEnabled(!allNull);
      setUserPermissions({
        can_view: data.can_view ?? false,
        can_overwrite: data.can_overwrite ?? false,
        can_delete_file: data.can_delete_file ?? false,
      });
    } catch (err) {
      console.error("Failed to load file user permissions:", err);
    }
  };

  useEffect(() => {
    if (!groupId || !file?.id) return;
    setPermissionRole("member");
    setPermissionUser("");
    setRoleOverrideEnabled(true);
    setUserOverrideEnabled(true);
    setRolePermissions(emptyPermissions);
    setUserPermissions(emptyPermissions);
    void loadRolePermissions("member");
  }, [groupId, file?.id]);

  const getMemberRole = (email) =>
    memberOptions.find((member) => member.value === email)?.role || "member";

  const saveRolePermissions = async () => {
    if (!groupId || !file?.id) return;
    try {
      const payload = roleOverrideEnabled
        ? rolePermissions
        : { can_view: null, can_overwrite: null, can_delete_file: null };
      await setGroupFileRolePermissions(groupId, file.id, permissionRole, payload);
      onStatus?.("File role permissions updated.");
    } catch (err) {
      console.error("Failed to update file role permissions:", err);
      onStatus?.(err?.message || "Failed to update file role permissions.");
    }
  };

  const saveUserPermissions = async () => {
    if (!groupId || !file?.id || !permissionUser) return;
    try {
      const payload = userOverrideEnabled
        ? userPermissions
        : { can_view: null, can_overwrite: null, can_delete_file: null };
      await setGroupFileUserPermissions(groupId, file.id, permissionUser, payload);
      onStatus?.("File user permissions updated.");
    } catch (err) {
      console.error("Failed to update file user permissions:", err);
      onStatus?.(err?.message || "Failed to update file user permissions.");
    }
  };

  if (!groupId || !file) {
    return (
      <div className="flex flex-col gap-6 border border-(--color-border) bg-(--color-bg) p-8 px-6 rounded-sm items-center justify-center text-center">
        <div className="w-12 h-12 rounded-full bg-(--color-bg-muted) flex items-center justify-center mb-2">
             <svg className="w-6 h-6 text-(--color-text-muted)" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
        </div>
        <h3 className="text-(--color-text-strong) text-lg font-bold">File Permissions</h3>
        <p className="text-(--color-text-muted) text-sm max-w-md">Select a file from the list to manage its specific access controls and override default group permissions.</p>
        <button
          type="button"
          onClick={onBack}
           className="mt-4 px-6 h-10 border border-(--color-border-strong) text-(--color-text-strong) text-xs font-bold uppercase tracking-wider hover:bg-(--color-bg-subtle) transition-colors rounded-sm"
        >
          Back to group
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4 border-b border-(--color-border) pb-6">
        <div>
          <h2 className="text-(--color-text-strong) text-xl font-bold leading-tight mb-1">File Permissions</h2>
          <div className="flex items-center gap-2 text-(--color-text-muted) text-xs font-mono">
             <span className="px-1.5 py-0.5 bg-(--color-bg-subtle) border border-(--color-border) rounded-sm">{file.filename}</span>
             <span>·</span>
             <span>{file.mime_type}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="px-4 h-8 border border-(--color-border) text-(--color-text-muted) text-[10px] font-bold uppercase tracking-wider hover:text-(--color-text-strong) hover:border-(--color-border-strong) transition-colors rounded-sm"
        >
          Back
        </button>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-4">
            <h4 className="text-(--color-text-strong) text-sm font-bold uppercase tracking-wider">Role Defaults</h4>
            <div className="flex flex-col gap-4 border border-(--color-border) bg-(--color-bg-subtle) p-4 rounded-sm">
            <select
                value={permissionRole}
                onChange={async (e) => {
                const nextRole = e.target.value;
                setPermissionRole(nextRole);
                if (roleOverrideEnabled) {
                    await loadRolePermissions(nextRole);
                } else {
                    await applyRoleDefaults(nextRole);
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
                    await applyRoleDefaults(permissionRole);
                    } else {
                    await loadRolePermissions(permissionRole);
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
                onClick={saveRolePermissions}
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
                value={permissionUser}
                onChange={async (e) => {
                const nextUser = e.target.value;
                setPermissionUser(nextUser);
                if (!nextUser) return;
                const memberRole = getMemberRole(nextUser);
                if (userOverrideEnabled) {
                    await loadUserPermissions(nextUser);
                } else {
                    await applyUserDefaults(memberRole);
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
                    if (!permissionUser) return;
                    const memberRole = getMemberRole(permissionUser);
                    if (useDefaults) {
                    await applyUserDefaults(memberRole);
                    } else {
                    await loadUserPermissions(permissionUser);
                    }
                }}
                className="accent-accent"
                />
                Use role defaults
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                {permissionFields.map((field) => (
                <label key={`${field.key}-user`} className={`flex items-center gap-2 text-sm font-mono cursor-pointer select-none ${!userOverrideEnabled ? "text-(--color-text-tertiary)" : "text-(--color-text-muted)"}`}>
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
                onClick={saveUserPermissions}
                className="mt-2 flex items-center justify-center h-8 px-4 border border-(--color-border-strong) text-(--color-text-strong) text-[10px] font-bold uppercase tracking-wider hover:bg-(--color-bg-subtle) transition-colors rounded-sm"
            >
                Save Changes
            </button>
            <p className="text-(--color-text-tertiary) text-xs font-mono mt-2">
                 * User overrides take priority.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
