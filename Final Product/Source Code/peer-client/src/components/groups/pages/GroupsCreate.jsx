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
        <div className="flex flex-col gap-8">
            <div className="flex flex-col border-b border-(--color-border) pb-8">
                <h1 className="text-4xl md:text-6xl font-light tracking-tighter text-(--color-text-strong) leading-[0.9] mb-4">
                    Create Group
                </h1>
                <p className="text-sm text-(--color-text-muted) max-w-2xl font-light">
                    Name your group to get started. You can invite members after creating it.
                    <span className="block mt-1 text-xs opacity-70">
                        Persists to backend if online; otherwise stored locally.
                    </span>
                </p>
            </div>

            <div className="flex flex-col gap-8 border border-(--color-border) bg-(--color-bg) p-6 rounded-sm">
                <label className="flex flex-col gap-2">
                    <span className="text-(--color-text-strong) text-sm font-bold uppercase tracking-wider">Group Name</span>
                    <input
                        type="text"
                        value={newGroupName}
                        onChange={(e) => setNewGroupName(e.target.value)}
                        placeholder="e.g., Algorithms Study Crew"
                        className="w-full px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors focus:ring-1 focus:ring-accent placeholder:text-(--color-text-tertiary)"
                    />
                </label>
                <div className="flex flex-col gap-2">
                    <span className="text-(--color-text-strong) text-sm font-bold uppercase tracking-wider">Visibility</span>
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
                                className={`flex flex-col gap-1 px-4 py-3 text-left transition-colors rounded-sm border ${newGroupVisibility === option.value
                                        ? "bg-accent text-white border-accent"
                                        : "bg-transparent text-(--color-text-muted) border-(--color-border) hover:border-accent hover:text-(--color-text-strong)"
                                    }`}
                            >
                                <span className="text-sm font-bold uppercase tracking-wider">{option.label}</span>
                                <span className="text-xs opacity-80 font-mono">{option.desc}</span>
                            </button>
                        ))}
                    </div>
                </div>
                <label className="flex flex-col gap-2">
                    <span className="text-(--color-text-strong) text-sm font-bold uppercase tracking-wider">Group Password</span>
                    <input
                        type="password"
                        value={newGroupPassword}
                        onChange={(e) => setNewGroupPassword(e.target.value)}
                        placeholder="Set a password (required to join)"
                        disabled={newGroupVisibility !== "protected"}
                        className={`w-full px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors focus:ring-1 focus:ring-accent placeholder:text-(--color-text-tertiary) ${newGroupVisibility !== "protected" ? "opacity-50 cursor-not-allowed" : ""}`}
                    />
                    <p className="text-(--color-text-muted) text-xs font-mono">
                        Share this password with members who need to join.
                    </p>
                </label>
                <div className="flex flex-wrap gap-3 pt-4 border-t border-(--color-border)">
                    <button
                        type="button"
                        onClick={cancelCreate}
                        className="flex items-center justify-center h-10 px-6 border border-(--color-border-strong) text-(--color-text-strong) text-xs font-bold uppercase tracking-wider hover:bg-(--color-bg-subtle) transition-colors rounded-sm"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={createGroup}
                        className="flex items-center justify-center h-10 px-6 bg-accent text-white text-xs font-bold uppercase tracking-wider hover:bg-accent/90 transition-colors rounded-sm"
                    >
                        Create Group
                    </button>
                </div>
            </div>
        </div>
    );
}