export function TabButton({ label, active, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`flex items-center justify-center h-10 px-6 text-xs font-bold uppercase tracking-wider transition-colors rounded-sm border ${
                active
                    ? "bg-accent text-white border-accent"
                    : "bg-transparent text-(--color-text-muted) border-(--color-border) hover:border-accent hover:text-(--color-text-strong)"
            }`}
        >
            {label}
        </button>
    );
}

export function GroupCard({ group, onOpen, onOpenEditor }) {
    return (
        <div className="flex flex-col gap-4 border border-(--color-border) bg-(--color-bg) p-5 rounded-sm hover:border-accent transition-colors group">
            <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                    <h3 className="text-(--color-text-strong) text-lg font-medium leading-tight">
                        {group.name}
                    </h3>
                    <p className="text-(--color-text-muted) text-sm leading-normal font-light">
                        {group.description}
                    </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                    <span className="px-2 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                        {group.role === "leader" ? "Leader" : "Member"}
                    </span>
                    {group.password && (
                        <span className="px-2 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                            Password
                        </span>
                    )}
                </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-2 mt-auto">
                 <div className="flex gap-2">
                    <span className="text-[10px] px-1.5 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) font-mono">
                        Members: {group.member_count ?? group.members.length}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) font-mono">
                        Invites: {group.invites.length}
                    </span>
                </div>
            </div>

            <div className="flex justify-end gap-3 mt-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                 <button
                    type="button"
                    onClick={onOpenEditor}
                     className="flex items-center justify-center h-8 px-3 border border-(--color-border-strong) text-(--color-text-strong) text-[10px] font-bold uppercase tracking-wider hover:bg-(--color-bg-subtle) transition-colors rounded-sm"
                >
                    Editor
                </button>
                <button
                    type="button"
                    onClick={onOpen}
                    className="flex items-center justify-center h-8 px-3 bg-accent text-white text-[10px] font-bold uppercase tracking-wider hover:bg-accent/90 transition-colors rounded-sm"
                >
                    Details
                </button>
            </div>
        </div>
    );
}

export function JoinResultRow({ group, onJoin }) {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-(--color-border) bg-(--color-bg-subtle) p-3 rounded-sm group hover:border-accent transition-colors">
            <div className="flex flex-col">
                <span className="font-medium text-(--color-text-strong)">{group.name}</span>
                <span className="text-(--color-text-tertiary) text-xs font-mono">ID: {group.id}</span>
            </div>
            <div className="flex items-center gap-3">
                {group.password && (
                     <span className="px-2 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                        Password
                    </span>
                )}
                <button
                    type="button"
                    onClick={onJoin}
                    className="flex items-center justify-center h-8 px-4 bg-accent text-white text-[10px] font-bold uppercase tracking-wider hover:bg-accent/90 transition-colors rounded-sm opacity-0 group-hover:opacity-100"
                >
                    Join
                </button>
            </div>
        </div>
    );
}

export function LocalGroupCard({ group, onJoin }) {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-(--color-border) bg-(--color-bg) p-4 rounded-sm hover:border-accent transition-colors group">
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                    <span className="text-(--color-text-strong) font-medium">{group.name}</span>
                    <span className="px-2 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                        Local peer
                    </span>
                    {group.password && (
                        <span className="px-2 py-0.5 bg-(--color-bg-muted) rounded-sm text-(--color-text-muted) border border-(--color-border) text-[10px] uppercase tracking-wider font-bold">
                            Password
                        </span>
                    )}
                </div>
                <p className="text-(--color-text-muted) text-sm font-light">{group.description}</p>
                {group.latencyMs != null && (
                    <p className="text-(--color-text-tertiary) text-xs font-mono mt-1">
                        Latency: {group.latencyMs} ms
                    </p>
                )}
            </div>
            <button
                type="button"
                onClick={onJoin}
                className="flex items-center justify-center h-8 px-4 bg-accent text-white text-[10px] font-bold uppercase tracking-wider hover:bg-accent/90 transition-colors rounded-sm opacity-0 group-hover:opacity-100"
            >
                Join from peer
            </button>
        </div>
    );
}