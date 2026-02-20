export default function GroupsCreate({
    newGroupName,
    setNewGroupName,
    newGroupVisibility,
    setNewGroupVisibility,
    newGroupPassword,
    setNewGroupPassword,
    cancelCreate,
    createGroup,
}) {
    return (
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
                                className={`flex flex-col gap-1 rounded-lg border px-4 py-3 text-left transition-colors ${newGroupVisibility === option.value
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
}