import { api } from "./client";

// Allow these reads to run in parallel with auth checks by disabling the global lock
export async function fetchMyGroups() {
    return api("/api/groups", {}, { useLock: false });
}

export async function discoverGroups(search = "") {
    const query = search ? `?search=${encodeURIComponent(search)}` : "";
    return api(`/api/groups/discover${query}`, {}, { useLock: false });
}

export async function createGroupApi(payload) {
    return api("/api/groups", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export async function joinGroupApi(payload) {
    return api("/api/groups/join", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export async function getGroupDetails(groupId) {
    return api(`/api/groups/${groupId}`, {}, { useLock: false });
}

export async function getGroupMembers(groupId) {
    return api(`/api/groups/${groupId}/members`, {}, { useLock: false });
}

export async function inviteToGroup(groupId, inviteeEmail) {
    return api(`/api/groups/${groupId}/invite`, {
        method: "POST",
        body: JSON.stringify({ inviteeEmail }),
    });
}

export async function inviteToGroupWithRole(groupId, inviteeEmail, role) {
    return api(`/api/groups/${groupId}/invite`, {
        method: "POST",
        body: JSON.stringify({ inviteeEmail, role }),
    });
}

export async function updateGroupMemberRole(groupId, memberId, role) {
    return api(`/api/groups/${groupId}/members/${memberId}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
    });
}

export async function removeGroupMember(groupId, memberId) {
    return api(`/api/groups/${groupId}/members/${memberId}`, {
        method: "DELETE",
    });
}

export async function getGroupFiles(groupId) {
    return api(`/api/groups/${groupId}/files`, {}, { useLock: false });
}
