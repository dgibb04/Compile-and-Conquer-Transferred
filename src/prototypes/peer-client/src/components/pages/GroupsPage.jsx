import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigation } from "../../context/NavigationContext";
import { WebrtcProvider } from "y-webrtc";
import * as Y from "yjs";
import { GROUP_ROUTES } from "../../constants/routes";
import {
  MOCK_DISCOVERABLE_GROUPS,
  MOCK_MEMBER_GROUPS,
} from "../../constants/groupSeeds";
import { PasswordModal } from "../groups/PasswordModal";
import {
  createGroupApi,
  discoverGroups,
  fetchMyGroups,
  joinGroupApi,
  getGroupDetails,
  getGroupMembers,
  inviteToGroupWithRole,
  updateGroupMemberRole,
  removeGroupMember,
  leaveGroup,
  transferGroupOwnership,
  deleteGroup,
  getGroupFiles,
  setGroupRolePermissions,
  setGroupUserPermissions,
  getGroupRolePermissions,
  getMyGroupPermissions,
  getGroupUserPermissions,
  getDefaultRolePermissions,
} from "../../api/groups";
import { API_BASE_URL } from "../../api/config";
import {
  downloadFileViaPeerHybrid,
  downloadFileViaServerHybrid,
} from "../../services/hybridFileService";
import { getPeerAvailabilityBatch, searchPeerInventory } from "../../api/peerFileService";
import { FilePermissionsPanel } from "../groups/FilePermissionsPanel";
import { deleteFile } from "../../api/files";

const randomColor = () => {
  const hue = Math.floor(Math.random() * 360);
  return `hsl(${hue}, 80%, 70%)`;
};

const getDisplayName = (user) =>
  user?.full_name || user?.name || user?.email || "Group Member";

const replaceSelfLabels = (members, selfName) =>
  (members || []).map((member) => {
    const value = member || "";
    const lower = value.toString().toLowerCase();
    if (lower === "you") return selfName;
    if (lower.includes("you") && lower.includes("leader")) return `${selfName} (Leader)`;
    return value;
  });

const normalizeGroup = (group) => ({
  invites: [],
  members: ["You"],
  role: "member",
  source: "cloud",
  ...group,
});

const mapBackendGroup = (group) =>
  normalizeGroup({
    id: group.id,
    name: group.name,
    description: group.description || "Backend group",
    members: group.member_count ? [`Members: ${group.member_count}`] : ["You"],
    member_count: group.member_count ?? null,
    invites: [],
    role: group.my_role === "owner" ? "leader" : group.my_role || "member",
    password: group.password_protected ? "protected" : null,
    is_public: !!group.is_public,
    password_protected: !!group.password_protected,
    source: "backend",
  });

function TabButton({ label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center rounded-lg h-10 px-4 text-sm font-semibold transition-colors border ${
        active
          ? "bg-(--color-bg-button-primary) text-(--color-text-on-primary) border-transparent"
          : "bg-(--color-bg-button) text-(--color-text) border-(--color-border)"
      } hover:bg-(--color-bg-button-hover)`}
    >
      {label}
    </button>
  );
}

function GroupCard({ group, onOpen, onOpenEditor }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-(--color-text) text-lg font-bold leading-tight tracking-tight">
            {group.name}
          </p>
          <p className="text-(--color-text-muted) text-sm leading-normal">
            {group.description}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-(--color-text-muted) text-xs font-semibold bg-(--color-bg-button) px-3 py-1 rounded-full">
            {group.role === "leader" ? "Leader" : "Member"}
          </span>
          {group.password && (
            <span className="text-(--color-text-muted) text-[11px] font-semibold bg-(--color-bg-button) px-2 py-1 rounded-full">
              Password
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-(--color-text-muted) text-sm">
        <span className="rounded-lg bg-(--color-bg-button) px-3 py-1">
          Members: {group.member_count ?? group.members.length}
        </span>
        <span className="rounded-lg bg-(--color-bg-button) px-3 py-1">
          Invites: {group.invites.length}
        </span>
      </div>
      <div className="flex justify-end gap-3">
        {onOpenEditor && (
          <button
            type="button"
            onClick={onOpenEditor}
            className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
          >
            Open Editor
          </button>
        )}
        <button
          type="button"
          onClick={onOpen}
          className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
        >
          Open
        </button>
      </div>
    </div>
  );
}

function JoinResultRow({ group, onJoin }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg bg-(--color-bg-button) px-3 py-2 text-(--color-text)">
      <div className="flex flex-col">
        <span className="font-semibold">{group.name}</span>
        <span className="text-(--color-text-muted) text-xs">ID: {group.id}</span>
      </div>
      <div className="flex items-center gap-2">
        {group.password && (
          <span className="text-(--color-text-muted) text-[11px] font-semibold bg-(--color-bg) px-2 py-1 rounded-full">
            Password
          </span>
        )}
        <button
          type="button"
          onClick={onJoin}
          className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
        >
          Join
        </button>
      </div>
    </div>
  );
}

function LocalGroupCard({ group, onJoin }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) px-4 py-3 shadow-sm">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="text-(--color-text) font-semibold">{group.name}</span>
          <span className="text-(--color-text-muted) text-xs bg-(--color-bg-button) px-2 py-1 rounded-full">
            Local peer
          </span>
          {group.password && (
            <span className="text-(--color-text-muted) text-[11px] font-semibold bg-(--color-bg-button) px-2 py-1 rounded-full">
              Password
            </span>
          )}
        </div>
        <p className="text-(--color-text-muted) text-sm">{group.description}</p>
        {group.latencyMs != null && (
          <p className="text-(--color-text-muted) text-xs">
            Estimated latency: {group.latencyMs} ms
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={onJoin}
        className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
      >
        Join from peer
      </button>
    </div>
  );
}

export default function GroupsPage({ initialView = "list" }) {
  const { navigateTo, setEditorSession, editorPeers, currentUser, currentPeerId } = useNavigation();

  const initialMyGroups = useMemo(() => MOCK_MEMBER_GROUPS.map(normalizeGroup), []);
  const [groups, setGroups] = useState(initialMyGroups);
  const [discoverableGroups, setDiscoverableGroups] = useState(() =>
    MOCK_DISCOVERABLE_GROUPS.map(normalizeGroup)
  );
  const [localGroups] = useState(() => []); // rely on real peer joins via manual entry

  const [backendAvailable, setBackendAvailable] = useState(false);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState(initialMyGroups[0]?.id || null);
  const [view, setView] = useState(initialView);
  const [tab, setTab] = useState("mine"); // mine | discover | local
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupPassword, setNewGroupPassword] = useState("");
  const [newGroupVisibility, setNewGroupVisibility] = useState("public");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [joinQuery, setJoinQuery] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [passwordPrompt, setPasswordPrompt] = useState({
    open: false,
    group: null,
    source: null,
  });
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [localRoomName, setLocalRoomName] = useState("");
  const [localDisplayName, setLocalDisplayName] = useState("");
  const [membersByGroup, setMembersByGroup] = useState({});
  const [groupFilesByGroup, setGroupFilesByGroup] = useState({});
  const [groupPeerAvailability, setGroupPeerAvailability] = useState({});
  const [groupLivePeerFilesByGroup, setGroupLivePeerFilesByGroup] = useState({});
  const [groupCapabilitiesByGroup, setGroupCapabilitiesByGroup] = useState({});
  const [rolePermissionRole, setRolePermissionRole] = useState("member");
  const [rolePermissions, setRolePermissions] = useState({
    can_view: false,
    can_upload: false,
    can_overwrite: false,
    can_delete_file: false,
    can_manage_members: false,
    can_invite: false,
    can_delete_group: false,
  });
  const [userPermissionTarget, setUserPermissionTarget] = useState("");
  const [userPermissions, setUserPermissions] = useState({
    can_view: false,
    can_upload: false,
    can_overwrite: false,
    can_delete_file: false,
    can_manage_members: false,
    can_invite: false,
    can_delete_group: false,
  });
  const [roleOverrideEnabled, setRoleOverrideEnabled] = useState(true);
  const [userOverrideEnabled, setUserOverrideEnabled] = useState(true);
  const [advertisedRooms, setAdvertisedRooms] = useState([]);
  const [discoveredRooms, setDiscoveredRooms] = useState([]);
  const [activeFilePermissionFile, setActiveFilePermissionFile] = useState(null);
  const [previousView, setPreviousView] = useState("detail");
  const [transferOwnerTarget, setTransferOwnerTarget] = useState("");
  const [roleDefaultsCache, setRoleDefaultsCache] = useState({});

  const refreshGroups = useCallback(async () => {
    try {
      const mine = await fetchMyGroups();
      const mapped = mine.map(mapBackendGroup);
      const hasBackendGroups = groups.some((group) => group.source === "backend");
      const shouldApplyBackend = mapped.length > 0 || hasBackendGroups;
      const nextGroups = shouldApplyBackend ? mapped : groups;

      if (shouldApplyBackend) {
        setGroups(mapped);
      }

      setAdvertisedRooms(
        nextGroups
          .filter((g) => g.is_public && !g.password_protected)
          .map((g) => ({
            id: g.id,
            name: g.name,
          }))
      );
      if (nextGroups.length && !nextGroups.some((g) => g.id === selectedGroupId)) {
        setSelectedGroupId(nextGroups[0].id);
        void loadMembers(nextGroups[0].id);
      } else if (selectedGroupId) {
        void loadMembers(selectedGroupId);
      }
    } catch (err) {
      console.error("Failed to refresh groups:", err);
    }
  }, [groups, selectedGroupId]);

  useEffect(() => {
    const name = getDisplayName(currentUser);
    if (currentUser && !localDisplayName) {
      setLocalDisplayName(name);
    }
  }, [currentUser, localDisplayName]);

  useEffect(() => {
    if (!currentUser) return;
    const name = getDisplayName(currentUser);
    setGroups((prev) =>
      prev.map((group) => ({
        ...group,
        members: replaceSelfLabels(group.members, name),
      }))
    );
  }, [currentUser]);

  useEffect(() => {
    async function loadFromBackend() {
      if (!currentUser) {
        setStatusMessage((prev) => prev || "Log in to load your groups from the backend.");
        return;
      }

      setLoadingGroups(true);
      try {
        const [mine, discover] = await Promise.all([fetchMyGroups(), discoverGroups()]);
        const mappedMine = mine.map(mapBackendGroup);
        const mappedDiscover = discover.map(mapBackendGroup);

        if (mappedMine.length > 0) {
          setGroups(mappedMine);
          setSelectedGroupId(mappedMine[0]?.id || null);
          setAdvertisedRooms(
            mappedMine
              .filter((g) => g.is_public && !g.password_protected)
              .map((g) => ({
                id: g.id,
                name: g.name,
              }))
          );
          if (mappedMine[0]?.id) {
            void loadMembers(mappedMine[0].id);
          }
        }
        if (mappedDiscover.length > 0) {
          setDiscoverableGroups(mappedDiscover);
        }

        setBackendAvailable(true);
        setStatusMessage((prev) => prev || "Connected to backend group service.");
      } catch (err) {
        const message = err?.message || "";
        const isAuth = message.toLowerCase().includes("unauthorized");
        const hint = isAuth
          ? "Log in to load your groups from the backend."
          : "Backend not reachable. Using local demo groups for now.";
        setStatusMessage((prev) => prev || `${hint} ${message}`);
      } finally {
        setLoadingGroups(false);
      }
    }

    loadFromBackend();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    const handleFocus = () => {
      void refreshGroups();
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [currentUser, refreshGroups]);

  // --- Local peer discovery (via shared discovery room on signaling server) ---
  useEffect(() => {
    const signalingUrl = import.meta.env.VITE_SIGNALING_URL || "ws://localhost:4444";
    const ydoc = new Y.Doc();
    const provider = new WebrtcProvider("c2c-group-discovery", ydoc, {
      signaling: [signalingUrl],
      peerOpts: {
        config: {
          iceServers: [
            { urls: "stun:stun.l.google.com:19302" },
            { urls: "stun:stun1.l.google.com:19302" },
            { urls: "stun:stun2.l.google.com:19302" },
          ],
        },
      },
    });

    const updateLocalState = () => {
      provider.awareness.setLocalStateField("rooms", advertisedRooms);
    };

    const handleAwareness = () => {
      const states = Array.from(provider.awareness.getStates().values());
      const rooms = [];
      states.forEach((state) => {
        const userRooms = state?.rooms || [];
        userRooms.forEach((r) => {
          rooms.push(r);
        });
      });

      const unique = [];
      const seen = new Set();
      rooms.forEach((room) => {
        if (!room?.id) return;
        if (seen.has(room.id)) return;
        seen.add(room.id);
        unique.push(room);
      });
      setDiscoveredRooms(unique);
    };

    provider.awareness.on("change", handleAwareness);
    updateLocalState();
    handleAwareness();

    return () => {
      provider.awareness.off("change", handleAwareness);
      provider.destroy();
    };
  }, [advertisedRooms]);

  const myGroups = useMemo(() => groups, [groups]);

  const selectedGroup = useMemo(
    () => groups.find((group) => group.id === selectedGroupId),
    [groups, selectedGroupId]
  );


  const matchingGroups = useMemo(() => {
    const q = joinQuery.trim().toLowerCase();
    if (!q) return [];
    return [...discoverableGroups].filter(
      (g) => g.name.toLowerCase().includes(q) || g.id.toLowerCase().includes(q)
    );
  }, [discoverableGroups, joinQuery]);

  const manualJoinCandidate = useMemo(() => {
    const value = joinQuery.trim();
    if (!value) return null;

    const exists = matchingGroups.some(
      (group) => group.id.toLowerCase() === value.toLowerCase() || group.name.toLowerCase() === value.toLowerCase()
    );
    if (exists) return null;

    return normalizeGroup({
      id: value,
      name: value,
      description: "Join by ID or name",
      password: null,
      source: "backend",
    });
  }, [joinQuery, matchingGroups]);

  const startCreateFlow = () => {
    setNewGroupName("");
    setNewGroupPassword("");
    setView("create");
    navigateTo(GROUP_ROUTES.list);
  };

  const cancelCreate = () => {
    setNewGroupName("");
    setNewGroupPassword("");
    setView("list");
    navigateTo(GROUP_ROUTES.list);
  };

  const openGroup = (groupId) => {
    setSelectedGroupId(groupId);
    setInviteEmail("");
    setView("detail");
    void loadMembers(groupId);
  };

  const startGroupEditor = (group) => {
    // If it's a confirmed backend group, use the URL param to let the editor fetch fresh data.
    // This allows deep linking and "Open in new tab".
    if (group.source === "backend") {
        setEditorSession(null);
        navigateTo(`editor?groupId=${group.id}`);
        return;
    }

    // If it's a test group, use a room with the same name
    const displayName = getDisplayName(currentUser);
    setEditorSession({
      room: group.id,
      name: displayName,
      groupName: group.name,
      color: randomColor(),
    });
    navigateTo("editor");
  };

  const createGroup = async () => {
    const name = newGroupName.trim();
    if (!name) return;

    const password = newGroupPassword.trim();
    const isPublic = newGroupVisibility === "public";
    const isProtected = newGroupVisibility === "protected";

    if (isProtected && !password) {
      setStatusMessage("Password is required for protected groups.");
      return;
    }
    setStatusMessage("");

    try {
      const created = await createGroupApi({
        name,
        password: isProtected ? password : "",
        is_public: isPublic,
      });
      const newGroup = {
        ...mapBackendGroup(created),
        members: ["You (Leader)"],
        role: "leader",
      };

      setBackendAvailable(true);
      setGroups((prev) => [...prev, newGroup]);
      setSelectedGroupId(newGroup.id);
      setStatusMessage("Group created. Opening shared editor...");
      setNewGroupPassword("");
      setNewGroupName("");
      setNewGroupVisibility("public");
    startGroupEditor(newGroup);
    setAdvertisedRooms((prev) => {
      if (prev.some((r) => r.id === newGroup.id)) return prev;
      if (newGroup.is_public && !newGroup.password_protected) {
        return [...prev, { id: newGroup.id, name: newGroup.name }];
      }
      return prev;
    });
    void refreshGroups();
    setView("detail");
    return;
  } catch (err) {
      setStatusMessage(
        err?.message || "Could not create group via backend. Saving locally instead."
      );
    }

    const fallbackGroup = normalizeGroup({
      id: `group-${Date.now()}`,
      name,
      description: "New group created locally. Connect to backend to persist.",
      members: ["You (Leader)"],
      invites: [],
      role: "leader",
      password: newGroupVisibility === "protected" ? password || "protected" : null,
      is_public: newGroupVisibility === "public",
      password_protected: newGroupVisibility === "protected",
    });

    setGroups((prev) => [...prev, fallbackGroup]);
    setSelectedGroupId(fallbackGroup.id);
    setNewGroupPassword("");
    setNewGroupName("");
    setNewGroupVisibility("public");
    startGroupEditor(fallbackGroup);
    setAdvertisedRooms((prev) => {
      if (prev.some((r) => r.id === fallbackGroup.id)) return prev;
      if (fallbackGroup.is_public && !fallbackGroup.password_protected) {
        return [...prev, { id: fallbackGroup.id, name: fallbackGroup.name }];
      }
      return prev;
    });
    void refreshGroups();
    setView("detail");
  };

  const finalizeLocalJoin = (group, password, source) => {
    void password;
    const joinedGroup = normalizeGroup({
      ...group,
      role: group.role === "leader" ? "leader" : "member",
      joinedVia: source,
    });

    setGroups((prev) => {
      if (prev.some((g) => g.id === joinedGroup.id)) return prev;
      return [...prev, joinedGroup];
    });

    setStatusMessage(
      `Joined ${group.name}${source === "local" ? " from a local peer" : ""}.`
    );
    setSelectedGroupId(joinedGroup.id);
    setView("detail");
    setJoinQuery("");
    startGroupEditor(joinedGroup);
  };

  const attemptJoin = async (group, source = "discover", providedPassword = "") => {
    if (!group) return;

    const shouldUseBackend = backendAvailable || source === "backend";
    if (shouldUseBackend && source !== "local") {
      try {
        const joined = await joinGroupApi({
          groupId: group.id,
          groupName: group.name,
          password: providedPassword || undefined,
        });

        const joinedGroup = normalizeGroup({
          ...group,
          id: group.id,
          role: joined.role === "owner" ? "leader" : joined.role || "member",
          password: joined.password_protected ? "protected" : group.password,
          source: "backend",
        });

        setBackendAvailable(true);
        setGroups((prev) => {
          if (prev.some((g) => g.id === joinedGroup.id)) return prev;
          return [...prev, joinedGroup];
        });

        setStatusMessage(
          `Joined ${group.name}${source === "local" ? " from a local peer" : ""}.`
        );
        setSelectedGroupId(joinedGroup.id);
        setView("detail");
        setJoinQuery("");
        startGroupEditor(joinedGroup);
        setAdvertisedRooms((prev) => {
          if (prev.some((r) => r.id === joinedGroup.id)) return prev;
          return [...prev, { id: joinedGroup.id, name: joinedGroup.name }];
        });
        void refreshGroups();
        return;
      } catch (err) {
        const msg = err?.message || "Join failed.";
        if (msg.toLowerCase().includes("password")) {
          setPasswordPrompt({ open: true, group, source: "backend" });
          setPasswordInput("");
          setPasswordError("");
        } else {
          setStatusMessage(msg);
        }
        return;
      }
    }

    if (group.password && !providedPassword && source === "local") {
      setPasswordPrompt({ open: true, group, source });
      setPasswordInput("");
      setPasswordError("");
      return;
    }

    finalizeLocalJoin(group, providedPassword, source);
    setAdvertisedRooms((prev) => {
      if (prev.some((r) => r.id === group.id)) return prev;
      return [...prev, { id: group.id, name: group.name }];
    });
    void refreshGroups();
  };

  const handleJoinRequest = (group, source = "discover") => {
    if (!group) return;

    if (groups.some((g) => g.id === group.id)) {
      setStatusMessage(`Already in ${group.name}.`);
      setSelectedGroupId(group.id);
      setView("detail");
      return;
    }

    if ((backendAvailable || source === "backend") && group.password) {
      setPasswordPrompt({ open: true, group, source: "backend" });
      setPasswordInput("");
      setPasswordError("");
      return;
    }

    if (source === "local" && group.password) {
      setPasswordPrompt({ open: true, group, source });
      setPasswordInput("");
      setPasswordError("");
      return;
    }

    attemptJoin(group, source);
  };

  const confirmPasswordJoin = () => {
    if (!passwordPrompt.group) return;
    if (!passwordInput.trim()) {
      setPasswordError("Password is required.");
      return;
    }
    setPasswordError("");

    const source = passwordPrompt.source || "discover";
    attemptJoin(passwordPrompt.group, source, passwordInput.trim());
    setPasswordPrompt({ open: false, group: null, source: null });
    setPasswordInput("");
  };

  const loadMembers = async (groupId) => {
    try {
      const [details, members, files, livePeerInventory, capabilities] = await Promise.all([
        getGroupDetails(groupId),
        getGroupMembers(groupId),
        getGroupFiles(groupId),
        searchPeerInventory({
          groupId,
          includePublic: false,
          limit: 300,
          excludePeerId: currentPeerId || null,
        }).catch(() => ({ files: [] })),
        getMyGroupPermissions(groupId).catch(() => null),
      ]);
      setMembersByGroup((prev) => ({
        ...prev,
        [groupId]: members,
      }));
      setGroupFilesByGroup((prev) => ({
        ...prev,
        [groupId]: files || [],
      }));
      const fileList = files || [];
      const availabilityResponse = await getPeerAvailabilityBatch(
        fileList.map((file) => file.id),
        { excludePeerId: currentPeerId || null }
      ).catch(() => ({ availability: {} }));
      const availabilityMap = availabilityResponse?.availability || {};
      const peerEntries = fileList.map((file) => {
        const count = Number(availabilityMap[String(file.id)] || 0);
        return [file.id, { livePeers: [], count }];
      });
      setGroupPeerAvailability((prev) => ({
        ...prev,
        [groupId]: Object.fromEntries(peerEntries),
      }));
      setGroupLivePeerFilesByGroup((prev) => ({
        ...prev,
        [groupId]: (() => {
          const filtered = (livePeerInventory.files || []).filter((entry) => {
            const sameUser = String(entry.user_id || "") === String(currentUser?.id || "");
            const samePeer = currentPeerId && String(entry.peer_id || "") === String(currentPeerId);
            return !sameUser && !samePeer;
          });

          const aggregated = new Map();
          for (const entry of filtered) {
            const key = `${entry.relative_path || entry.filename}::${entry.visibility || "group"}`;
            const owner = entry.owner_name || "Peer";
            if (!aggregated.has(key)) {
              aggregated.set(key, {
                id: `peer-share:${entry.peer_id}:${entry.share_id}`,
                share_id: entry.share_id,
                peer_id: entry.peer_id,
                peer_only: true,
                relative_path: entry.relative_path,
                filename: entry.filename,
                mime_type: entry.mime_type || "application/octet-stream",
                owner_name: owner,
                owner_email: entry.owner_email || null,
                group_name: "Group scoped",
                tags: Array.isArray(entry.metadata?.tags) ? entry.metadata.tags : [],
                course_id: entry.metadata?.course_id || null,
                project_id: entry.metadata?.project_id || null,
                size_bytes: entry.size_bytes ?? null,
                updated_at: entry.updated_at,
                visibility: "group",
                peerCount: 1,
                _owners: new Set([owner]),
              });
              continue;
            }

            const existing = aggregated.get(key);
            existing.peerCount += 1;
            if (entry.updated_at && (!existing.updated_at || new Date(entry.updated_at) > new Date(existing.updated_at))) {
              existing.updated_at = entry.updated_at;
            }
            existing._owners.add(owner);
          }

          return Array.from(aggregated.values()).map((item) => {
            const owners = Array.from(item._owners);
            const ownerLabel =
              owners.length <= 2
                ? owners.join(", ")
                : `${owners.slice(0, 2).join(", ")} +${owners.length - 2}`;
            return {
              ...item,
              owner_name: ownerLabel || item.owner_name,
              peerCount: Number(item.peerCount || 1),
            };
          });
        })(),
      }));
      if (capabilities) {
        setGroupCapabilitiesByGroup((prev) => ({
          ...prev,
          [groupId]: capabilities,
        }));
      }

      setGroups((prev) =>
        prev.map((g) =>
          g.id === groupId
            ? {
                ...g,
                description: details.description || g.description,
                members: members.map((m) => m.username || m.email || m.id),
                is_public: details.is_public ?? g.is_public,
                password_protected: details.password_protected ?? g.password_protected,
                member_count: details.member_count ?? g.member_count,
              }
            : g
        )
      );
    } catch (err) {
      console.error("Failed to load members", err);
    }
  };

  const downloadGroupFileServer = async (file) => {
    try {
      if (file?.peer_only) {
        throw new Error("Peer-only files cannot be downloaded from the server.");
      }
      await downloadFileViaServerHybrid(file);
    } catch (err) {
      setStatusMessage(err?.message || "Server download failed.");
    }
  };

  const downloadGroupFilePeer = async (file) => {
    try {
      if (!file?.peer_only && (peerAvailability[file.id]?.count || 0) === 0) {
        throw new Error("No live peers available for this file.");
      }
      await downloadFileViaPeerHybrid(file);
    } catch (err) {
      setStatusMessage(err?.message || "Peer download failed.");
    }
  };

  const roleOptions = [
    { value: "member", label: "Member" },
    { value: "student", label: "Student" },
    { value: "ta", label: "TA" },
    { value: "instructor", label: "Instructor" },
    { value: "admin", label: "Admin" },
  ];

  const permissionFields = [
    { key: "can_view", label: "View files" },
    { key: "can_upload", label: "Upload files" },
    { key: "can_overwrite", label: "Overwrite files" },
    { key: "can_delete_file", label: "Delete files" },
    { key: "can_manage_members", label: "Manage members" },
    { key: "can_invite", label: "Invite members" },
    { key: "can_delete_group", label: "Delete group" },
  ];

  const buildMemberOptions = (groupId) =>
    (membersByGroup[groupId] || [])
      .map((member) => {
        const email = member.email || member.username;
        if (!email) return null;
        return {
          value: email,
          label: member.full_name ? `${member.full_name} (${email})` : email,
          role: member.role || "member",
        };
      })
      .filter(Boolean);

  const loadRoleDefaults = async (role) => {
    if (!role) return null;
    if (roleDefaultsCache[role]) {
      return roleDefaultsCache[role];
    }
    try {
      const defaults = await getDefaultRolePermissions(role);
      setRoleDefaultsCache((prev) => ({ ...prev, [role]: defaults }));
      return defaults;
    } catch (err) {
      console.error("Failed to load default role permissions:", err);
      return null;
    }
  };

  const applyRolePermissions = async () => {
    if (!selectedGroup) return;
    try {
      const payload = roleOverrideEnabled
        ? rolePermissions
        : {
            can_view: null,
            can_upload: null,
            can_overwrite: null,
            can_delete_file: null,
            can_manage_members: null,
            can_invite: null,
            can_delete_group: null,
        };
      await setGroupRolePermissions(selectedGroup.id, rolePermissionRole, payload);
      setStatusMessage("Role permissions updated.");
    } catch (err) {
      console.error("Failed to update role permissions:", err);
      setStatusMessage(err?.message || "Failed to update role permissions.");
    }
  };

  const applyUserPermissions = async () => {
    if (!selectedGroup || !userPermissionTarget.trim()) return;
    try {
      const payload = userOverrideEnabled
        ? userPermissions
        : {
            can_view: null,
            can_upload: null,
            can_overwrite: null,
            can_delete_file: null,
            can_manage_members: null,
            can_invite: null,
            can_delete_group: null,
        };
      await setGroupUserPermissions(selectedGroup.id, userPermissionTarget.trim(), payload);
      setStatusMessage("User permissions updated.");
      setUserPermissionTarget("");
    } catch (err) {
      console.error("Failed to update user permissions:", err);
      setStatusMessage(err?.message || "Failed to update user permissions.");
    }
  };

  const inviteMember = async () => {
    const email = inviteEmail.trim();
    if (!email || !selectedGroup) return;

    try {
      await inviteToGroupWithRole(selectedGroup.id, email, inviteRole);
      const updated = groups.map((group) =>
        group.id === selectedGroup.id
          ? { ...group, invites: [...group.invites, `${email} (${inviteRole})`] }
          : group
      );
      setGroups(updated);
      setInviteEmail("");
      setInviteRole("member");
      setStatusMessage("Invite sent.");
    } catch (err) {
      console.error("Failed to invite member:", err);
      setStatusMessage(err?.message || "Failed to send invite.");
    }
  };

  const changeMemberRole = async (memberId, role) => {
    if (!selectedGroup) return;
    try {
      await updateGroupMemberRole(selectedGroup.id, memberId, role);
      await loadMembers(selectedGroup.id);
      setStatusMessage("Member role updated.");
    } catch (err) {
      console.error("Failed to update member role:", err);
      setStatusMessage(err?.message || "Failed to update member role.");
    }
  };

  const removeMember = async (memberId) => {
    if (!selectedGroup) return;
    if (!window.confirm("Remove this member from the group?")) return;
    try {
      await removeGroupMember(selectedGroup.id, memberId);
      await loadMembers(selectedGroup.id);
      setStatusMessage("Member removed.");
    } catch (err) {
      console.error("Failed to remove member:", err);
      setStatusMessage(err?.message || "Failed to remove member.");
    }
  };

  const handleLeaveGroup = async () => {
    if (!selectedGroup) return;
    if (!window.confirm("Are you sure you want to leave this group?")) return;
    try {
      await leaveGroup(selectedGroup.id);
      setStatusMessage("You left the group.");
      await refreshGroups();
      setView("list");
    } catch (err) {
      console.error("Failed to leave group:", err);
      setStatusMessage(err?.message || "Failed to leave group.");
    }
  };

  const handleTransferOwnership = async () => {
    if (!selectedGroup || !transferOwnerTarget) return;
    if (!window.confirm("Transfer ownership to this member? You will become an admin.")) return;
    try {
      await transferGroupOwnership(selectedGroup.id, transferOwnerTarget);
      setStatusMessage("Ownership transferred.");
      setTransferOwnerTarget("");
      await refreshGroups();
      await loadMembers(selectedGroup.id);
    } catch (err) {
      console.error("Failed to transfer ownership:", err);
      setStatusMessage(err?.message || "Failed to transfer ownership.");
    }
  };

  const handleTransferAndLeave = async () => {
    if (!selectedGroup || !transferOwnerTarget) return;
    if (!window.confirm("Transfer ownership and leave the group?")) return;
    try {
      await transferGroupOwnership(selectedGroup.id, transferOwnerTarget);
      await leaveGroup(selectedGroup.id);
      setStatusMessage("Ownership transferred. You left the group.");
      setTransferOwnerTarget("");
      await refreshGroups();
      setView("list");
    } catch (err) {
      console.error("Failed to transfer ownership and leave:", err);
      setStatusMessage(err?.message || "Failed to transfer ownership and leave.");
    }
  };

  const handleDeleteGroup = async () => {
    if (!selectedGroup) return;
    if (!window.confirm("Delete this group permanently? This cannot be undone.")) return;
    try {
      await deleteGroup(selectedGroup.id);
      setStatusMessage("Group deleted.");
      await refreshGroups();
      setView("list");
    } catch (err) {
      console.error("Failed to delete group:", err);
      setStatusMessage(err?.message || "Failed to delete group.");
    }
  };

  const handleDeleteFile = async (fileId) => {
    if (!selectedGroup) return;
    if (!window.confirm("Delete this file from the group? This cannot be undone.")) return;
    try {
      await deleteFile(fileId);
      await loadGroupFiles(selectedGroup.id);
      setStatusMessage("File deleted.");
    } catch (err) {
      console.error("Failed to delete file:", err);
      setStatusMessage(err?.message || "Failed to delete file.");
    }
  };

  const renderListView = () => (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-(--color-text) text-3xl font-bold leading-tight tracking-tight">
            Groups
          </p>
          <p className="text-(--color-text-muted) text-base leading-normal max-w-2xl">
            Organize collaborators into focused groups. Create a group, invite teammates,
            and keep everything organized in one place.
          </p>
          <p className="text-(--color-text-muted) text-xs leading-normal max-w-2xl">
            Groups sync with the backend when available; if the API is offline, local demo data is used.
          </p>
        </div>
        <button
          type="button"
          onClick={startCreateFlow}
          className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
        >
          Create Group
        </button>
      </div>

      {loadingGroups && (
        <div className="rounded-lg border border-(--color-border) bg-(--color-bg-button) px-4 py-3 text-(--color-text)">
          Loading groups from backend...
        </div>
      )}

      {statusMessage && (
        <div className="rounded-lg border border-(--color-border) bg-(--color-bg-button) px-4 py-3 text-(--color-text)">
          {statusMessage}
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-lg border border-(--color-border) bg-(--color-bg) p-5 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <TabButton label="My groups" active={tab === "mine"} onClick={() => setTab("mine")} />
          <TabButton
            label="Discover"
            active={tab === "discover"}
            onClick={() => setTab("discover")}
          />
          <TabButton
            label="Local peers"
            active={tab === "local"}
            onClick={() => setTab("local")}
          />
        </div>

        {tab === "mine" && (
          <div className="flex flex-col gap-3">
            {myGroups.length === 0 && (
              <p className="text-(--color-text-muted) text-sm">
                You are not in any groups yet.
              </p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myGroups.map((group) => (
                <GroupCard
                  key={group.id}
                  group={group}
                  onOpen={() => openGroup(group.id)}
                  onOpenEditor={() => startGroupEditor(group)}
                />
              ))}
            </div>
          </div>
        )}

        {tab === "discover" && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <p className="text-(--color-text) text-lg font-bold leading-tight">
                Join an existing group
              </p>
              <p className="text-(--color-text-muted) text-sm leading-normal">
                Type a group name to search or enter an exact group ID. If a group is protected, a password prompt will appear.
              </p>
            </div>
            <input
              type="text"
              value={joinQuery}
              onChange={(e) => setJoinQuery(e.target.value)}
              placeholder="Search by group name or ID"
              className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-4 py-3 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
            />
            <div className="flex flex-col gap-2">
              {joinQuery.trim() === "" && (
                <p className="text-(--color-text-muted) text-sm">
                  Start typing to find a group.
                </p>
              )}
              {joinQuery.trim() !== "" && matchingGroups.length === 0 && (
                <p className="text-(--color-text-muted) text-sm">No groups match that name.</p>
              )}
              {matchingGroups.map((group) => (
                <JoinResultRow
                  key={group.id}
                  group={group}
                  onJoin={() => handleJoinRequest(group, group.source === "local" ? "local" : "discover")}
                />
              ))}
              {manualJoinCandidate && (
                <JoinResultRow
                  key={manualJoinCandidate.id}
                  group={manualJoinCandidate}
                  onJoin={() => handleJoinRequest(manualJoinCandidate, "backend")}
                />
              )}
            </div>
          </div>
        )}

        {tab === "local" && (
          <div className="flex flex-col gap-3">
            <p className="text-(--color-text) text-lg font-bold leading-tight">
              Peers on your network
            </p>
            <p className="text-(--color-text-muted) text-sm">
              Discovered rooms broadcast via the signaling server. Join to collaborate instantly.
            </p>
            <div className="flex flex-col gap-2">
              {discoveredRooms.length === 0 && (
                <p className="text-(--color-text-muted) text-sm">No rooms discovered yet.</p>
              )}
              {discoveredRooms.map((group) => (
                <LocalGroupCard
                  key={group.id}
                  group={group}
                  onJoin={() =>
                    handleJoinRequest(
                      normalizeGroup({ ...group, source: "local" }),
                      "local"
                    )
                  }
                />
              ))}
            </div>
            <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-4">
              <p className="text-(--color-text) text-sm font-semibold">Announce a room</p>
              <label className="flex flex-col gap-1">
                <span className="text-(--color-text) text-sm font-semibold">Room name</span>
                <input
                  type="text"
                  value={localRoomName}
                  onChange={(e) => setLocalRoomName(e.target.value)}
                  placeholder="e.g., study-group-101"
                  className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-4 py-3 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-(--color-text) text-sm font-semibold">Your display name</span>
                <input
                  type="text"
                  value={localDisplayName}
                  onChange={(e) => setLocalDisplayName(e.target.value)}
                  placeholder="Your name"
                  className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-4 py-3 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  const room = localRoomName.trim();
                  const name = localDisplayName.trim() || "Peer";
                  if (!room) {
                    setStatusMessage("Enter a room name to join peers.");
                    return;
                  }
                  const session = {
                    room,
                    name,
                    groupName: room,
                    color: randomColor(),
                  };
                  setEditorSession(session);
                  setAdvertisedRooms((prev) => {
                    if (prev.some((r) => r.id === room)) return prev;
                    return [...prev, { id: room, name: room }];
                  });
                  navigateTo("editor");
                }}
                className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
              >
                Join & broadcast room
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderCreateView = () => (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-(--color-text) text-3xl font-bold leading-tight tracking-tight">
          Create a Group
        </p>
        <p className="text-(--color-text-muted) text-base leading-normal max-w-2xl">
          Name your group to get started. You can invite members after creating it.
        </p>
        <p className="text-(--color-text-muted) text-sm leading-normal max-w-2xl">
          If the backend API is online, the group is persisted there; otherwise it is stored locally for demo purposes.
        </p>
      </div>

      <div className="flex flex-col gap-4 rounded-lg border border-(--color-border) bg-(--color-bg) p-6 shadow-sm">
        <label className="flex flex-col gap-2">
          <span className="text-(--color-text) text-sm font-semibold">Group Name</span>
          <input
            type="text"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="e.g., Algorithms Study Crew"
            className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-4 py-3 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
          />
        </label>
        <div className="flex flex-col gap-2">
          <span className="text-(--color-text) text-sm font-semibold">Visibility</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { value: "public", label: "Public", desc: "Visible in discover." },
              { value: "protected", label: "Password", desc: "Join with a password." },
              { value: "private", label: "Private", desc: "Invite only." },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setNewGroupVisibility(option.value)}
                className={`flex flex-col gap-1 rounded-lg border px-4 py-3 text-left transition-colors ${
                  newGroupVisibility === option.value
                    ? "border-transparent bg-(--color-bg-button-primary) text-(--color-text-on-primary)"
                    : "border-(--color-border) bg-(--color-bg-button) text-(--color-text) hover:bg-(--color-bg-button-hover)"
                }`}
              >
                <span className="text-sm font-semibold">{option.label}</span>
                <span className="text-xs opacity-80">{option.desc}</span>
              </button>
            ))}
          </div>
        </div>
        <label className="flex flex-col gap-2">
          <span className="text-(--color-text) text-sm font-semibold">Group Password</span>
          <input
            type="password"
            value={newGroupPassword}
            onChange={(e) => setNewGroupPassword(e.target.value)}
            placeholder="Set a password (required to join)"
            disabled={newGroupVisibility !== "protected"}
            className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-4 py-3 focus:outline-none focus:ring-2 focus:ring-(--color-accent)"
          />
          <p className="text-(--color-text-muted) text-xs">
            Share this password with members who need to join.
          </p>
        </label>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={cancelCreate}
            className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={createGroup}
            className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
          >
            Create Group
          </button>
        </div>
      </div>
    </div>
  );

  const renderDetailView = () => {
    if (!selectedGroup) return null;

    const isLeader = selectedGroup.role === "leader";
    const capabilities = groupCapabilitiesByGroup[selectedGroup.id] || {};
    const canManageMembers = Boolean(capabilities.can_manage_members) || isLeader;
    const canInviteMembers = Boolean(capabilities.can_invite) || isLeader;
    const canDeleteFiles = Boolean(capabilities.can_delete_file) || isLeader;
    const canDeleteCurrentGroup = Boolean(capabilities.can_delete_group) || isLeader;
    const memberRecords = membersByGroup[selectedGroup.id] || [];
    const memberOptions = buildMemberOptions(selectedGroup.id);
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
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-(--color-text) ${
                    activeNames.has(member.display.toString().toLowerCase())
                      ? "bg-(--color-bg-button)"
                      : "bg-(--color-bg)"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        activeNames.has(member.display.toString().toLowerCase())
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
                    {canManageMembers && (
                      <button
                        type="button"
                        onClick={() => {
                          setPreviousView(view);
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
  };

  const renderFilePermissionsView = () => {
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
  };

  return (
    <div
      className="relative flex h-auto min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) group/design-root overflow-x-hidden"
      style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
    >
      <div className="layout-container flex h-full grow flex-col">
        <div className="px-4 sm:px-10 lg:px-40 flex flex-1 justify-center py-8">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1 gap-6">
            {view === "list" && renderListView()}
            {view === "create" && renderCreateView()}
            {view === "detail" && renderDetailView()}
            {view === "file-permissions" && renderFilePermissionsView()}
          </div>
        </div>
      </div>

      <PasswordModal
        open={passwordPrompt.open}
        groupName={passwordPrompt.group?.name || ""}
        passwordValue={passwordInput}
        onPasswordChange={setPasswordInput}
        onSubmit={confirmPasswordJoin}
        onClose={() => {
          setPasswordPrompt({ open: false, group: null, source: null });
          setPasswordInput("");
          setPasswordError("");
        }}
        error={passwordError}
      />
    </div>
  );
}
