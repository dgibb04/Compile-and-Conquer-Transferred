export function TabButton({ label, active, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`flex items-center justify-center rounded-lg h-10 px-4 text-sm font-semibold transition-colors border ${active
                    ? "bg-(--color-bg-button-primary) text-(--color-text-on-primary) border-transparent"
                    : "bg-(--color-bg-button) text-(--color-text) border-(--color-border)"
                } hover:bg-(--color-bg-button-hover)`}
        >
            {label}
        </button>
    );
}

export function GroupCard({ group, onOpen, onOpenEditor }) {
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

export function JoinResultRow({ group, onJoin }) {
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

export function LocalGroupCard({ group, onJoin }) {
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