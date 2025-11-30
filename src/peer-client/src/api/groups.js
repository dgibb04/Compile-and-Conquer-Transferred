import { api } from "./client";

export async function fetchMyGroups() {
    return api("/api/groups");
}

export async function discoverGroups(search = "") {
    const query = search ? `?search=${encodeURIComponent(search)}` : "";
    return api(`/api/groups/discover${query}`);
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
