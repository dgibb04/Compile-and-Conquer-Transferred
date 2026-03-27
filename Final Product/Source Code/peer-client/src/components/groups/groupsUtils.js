export const randomColor = () => {
    const hue = Math.floor(Math.random() * 360);
    return `hsl(${hue}, 80%, 70%)`;
};

export const getDisplayName = (user) =>
    user?.full_name || user?.name || user?.email || "Group Member";

export const replaceSelfLabels = (members, selfName) =>
    (members || []).map((member) => {
        const value = member || "";
        const lower = value.toString().toLowerCase();
        if (lower === "you") return selfName;
        if (lower.includes("you") && lower.includes("leader")) return `${selfName} (Leader)`;
        return value;
    });

export const normalizeGroup = (group) => ({
    invites: [],
    members: ["You"],
    role: "member",
    source: "cloud",
    ...group,
});

export const mapBackendGroup = (group) =>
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