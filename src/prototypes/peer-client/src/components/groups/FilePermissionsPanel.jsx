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
      <div className="flex flex-col gap-4 rounded-lg border border-(--color-border) bg-(--color-bg) p-5 shadow-sm">
        <p className="text-(--color-text) text-lg font-bold">File permissions</p>
        <p className="text-(--color-text-muted) text-sm">Select a file to manage permissions.</p>
        <button
          type="button"
          onClick={onBack}
          className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
        >
          Back to group
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-(--color-text) text-2xl font-bold leading-tight">File permissions</p>
          <p className="text-(--color-text-muted) text-sm">
            {file.filename} · {file.mime_type}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="flex items-center justify-center rounded-lg h-9 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
        >
          Back to group
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-4 shadow-sm">
          <p className="text-(--color-text) text-sm font-semibold">Role defaults</p>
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
                  await applyRoleDefaults(permissionRole);
                } else {
                  await loadRolePermissions(permissionRole);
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
            onClick={saveRolePermissions}
            className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
          >
            Save role permissions
          </button>
        </div>

        <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-4 shadow-sm">
          <p className="text-(--color-text) text-sm font-semibold">User override</p>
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
                if (!permissionUser) return;
                const memberRole = getMemberRole(permissionUser);
                if (useDefaults) {
                  await applyUserDefaults(memberRole);
                } else {
                  await loadUserPermissions(permissionUser);
                }
              }}
            />
            Use role defaults
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {permissionFields.map((field) => (
              <label key={`${field.key}-user`} className="flex items-center gap-2 text-sm text-(--color-text)">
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
            onClick={saveUserPermissions}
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
  );
}
