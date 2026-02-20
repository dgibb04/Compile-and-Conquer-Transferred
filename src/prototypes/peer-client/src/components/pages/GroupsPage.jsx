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
import { deleteFile } from "../../api/files";
import { getDisplayName, normalizeGroup, replaceSelfLabels, mapBackendGroup, randomColor } from "../groups/groupsUtils";
import GroupsList from "../groups/pages/GroupsList";
import GroupsCreate from "../groups/pages/GroupsCreate";
import GroupsDetail from "../groups/pages/GroupsDetail";
import GroupsFilePermissions from "../groups/pages/GroupsFilePermissions";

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
        <GroupsList
            startCreateFlow={startCreateFlow}
            loadingGroups={loadingGroups}
            statusMessage={statusMessage}
            tab={tab}
            setTab={setTab}
            myGroups={myGroups}
            openGroup={openGroup}
            startGroupEditor={startGroupEditor}
            joinQuery={joinQuery}
            setJoinQuery={setJoinQuery}
            matchingGroups={matchingGroups}
            handleJoinRequest={handleJoinRequest}
            manualJoinCandidate={manualJoinCandidate}
            discoveredRooms={discoveredRooms}
            localRoomName={localRoomName}
            setLocalRoomName={setLocalRoomName}
            localDisplayName={localDisplayName}
            setLocalDisplayName={setLocalDisplayName}
            setStatusMessage={setStatusMessage}
            setEditorSession={setEditorSession}
            setAdvertisedRooms={setAdvertisedRooms}
            navigateTo={navigateTo}
        />
    );

    const renderCreateView = () => (
        <GroupsCreate
            newGroupName={newGroupName}
            setNewGroupName={setNewGroupName}
            newGroupVisibility={newGroupVisibility}
            setNewGroupVisibility={setNewGroupVisibility}
            newGroupPassword={newGroupPassword}
            setNewGroupPassword={setNewGroupPassword}
            cancelCreate={cancelCreate}
            createGroup={createGroup}
        />
    );

    const renderDetailView = () => (
        <GroupsDetail
            selectedGroup={selectedGroup}
            setView={setView}
            startGroupEditor={startGroupEditor}
            groupCapabilitiesByGroup={groupCapabilitiesByGroup}
            membersByGroup={membersByGroup}
            editorPeers={editorPeers}
            roleOptions={roleOptions}
            changeMemberRole={changeMemberRole}
            removeMember={removeMember}
            inviteEmail={inviteEmail}
            setInviteEmail={setInviteEmail}
            inviteRole={inviteRole}
            setInviteRole={setInviteRole}
            inviteMember={inviteMember}
            rolePermissionRole={rolePermissionRole}
            setRolePermissionRole={setRolePermissionRole}
            roleOverrideEnabled={roleOverrideEnabled}
            setRoleOverrideEnabled={setRoleOverrideEnabled}
            rolePermissions={rolePermissions}
            setRolePermissions={setRolePermissions}
            applyRolePermissions={applyRolePermissions}
            permissionFields={permissionFields}
            loadRoleDefaults={loadRoleDefaults}
            userPermissionTarget={userPermissionTarget}
            setUserPermissionTarget={setUserPermissionTarget}
            memberOptions={buildMemberOptions(selectedGroup?.id)}
            userOverrideEnabled={userOverrideEnabled}
            setUserOverrideEnabled={setUserOverrideEnabled}
            userPermissions={userPermissions}
            setUserPermissions={setUserPermissions}
            applyUserPermissions={applyUserPermissions}
            groupFilesByGroup={groupFilesByGroup}
            downloadGroupFileServer={downloadGroupFileServer}
            handleDeleteFile={handleDeleteFile}
            groupLivePeerFilesByGroup={groupLivePeerFilesByGroup}
            groupPeerAvailability={groupPeerAvailability}
            downloadGroupFilePeer={downloadGroupFilePeer}
            currentUser={currentUser}
            transferOwnerTarget={transferOwnerTarget}
            setTransferOwnerTarget={setTransferOwnerTarget}
            handleTransferOwnership={handleTransferOwnership}
            handleTransferAndLeave={handleTransferAndLeave}
            handleDeleteGroup={handleDeleteGroup}
            handleLeaveGroup={handleLeaveGroup}
            setPreviousView={setPreviousView}
            setActiveFilePermissionFile={setActiveFilePermissionFile}
            loadMembers={loadMembers}
        />
    );

    const renderFilePermissionsView = () => (
        <GroupsFilePermissions
            selectedGroup={selectedGroup}
            activeFilePermissionFile={activeFilePermissionFile}
            groupCapabilitiesByGroup={groupCapabilitiesByGroup}
            previousView={previousView}
            setView={setView}
            roleOptions={roleOptions}
            buildMemberOptions={buildMemberOptions}
            loadRoleDefaults={loadRoleDefaults}
            setStatusMessage={setStatusMessage}
        />
    );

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