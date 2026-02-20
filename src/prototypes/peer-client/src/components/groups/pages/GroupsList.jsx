import { TabButton, GroupCard, JoinResultRow, LocalGroupCard } from "../GroupsComponents";
import { normalizeGroup, randomColor } from "../groupsUtils";

export default function GroupsList({
    startCreateFlow,
    loadingGroups,
    statusMessage,
    tab,
    setTab,
    myGroups,
    openGroup,
    startGroupEditor,
    joinQuery,
    setJoinQuery,
    matchingGroups,
    handleJoinRequest,
    manualJoinCandidate,
    discoveredRooms,
    localRoomName,
    setLocalRoomName,
    localDisplayName,
    setLocalDisplayName,
    setStatusMessage,
    setEditorSession,
    setAdvertisedRooms,
    navigateTo,
}) {
    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-wrap items-end justify-between gap-8 mb-4 border-b border-(--color-border) pb-8">
                <div>
                    <h1 className="text-4xl md:text-6xl font-light tracking-tighter text-(--color-text-strong) leading-[0.9] mb-4">
                        Groups
                    </h1>
                    <p className="text-sm text-(--color-text-muted) max-w-2xl font-light">
                        Organize collaborators into focused groups and keep everything organized in one place.
                        <span className="block mt-1 text-xs opacity-70">
                            Syncs with backend when available; uses local demo data if offline.
                        </span>
                    </p>
                    
                </div>
                <div className="text-right flex flex-col items-end gap-4">
                     <p className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-muted)">
                        Collaborate with Peers
                    </p>
                    <button
                        type="button"
                        onClick={startCreateFlow}
                        className="flex items-center justify-center h-10 px-6 bg-accent text-white text-xs font-bold uppercase tracking-wider hover:bg-accent/90 transition-colors rounded-sm"
                    >
                        Create Group
                    </button>
                </div>
            </div>

            {loadingGroups && (
                <div className="rounded-lg border border-(--color-border) bg-(--color-bg-button) px-4 py-3 text-(--color-text)">
                    Loading groups from backend...
                </div>
            )}

            {statusMessage && (
                <div className="bg-accent/5 border border-accent/20 text-accent p-4 text-sm font-mono rounded-sm">
                    {statusMessage}
                </div>
            )}

            <div className="flex flex-col gap-8">
                <div className="flex flex-wrap gap-2 pb-4 border-b border-(--color-border)">
                    <TabButton label="My Groups" active={tab === "mine"} onClick={() => setTab("mine")} />
                    <TabButton
                        label="Discover"
                        active={tab === "discover"}
                        onClick={() => setTab("discover")}
                    />
                    <TabButton
                        label="Local Peers"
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
                    <div className="flex flex-col gap-6">
                        <div className="flex flex-col gap-2">
                            <h3 className="text-(--color-text-strong) text-lg font-medium leading-tight">
                                Join an existing group
                            </h3>
                            <p className="text-(--color-text-muted) text-sm leading-normal font-light">
                                Type a group name to search or enter an exact group ID. If a group is protected, a password prompt will appear.
                            </p>
                        </div>
                        <input
                            type="text"
                            value={joinQuery}
                            onChange={(e) => setJoinQuery(e.target.value)}
                            placeholder="Search by group name or ID..."
                            className="w-full px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors focus:ring-1 focus:ring-accent placeholder:text-(--color-text-tertiary)"
                        />
                        <div className="flex flex-col gap-2">
                            {joinQuery.trim() === "" && (
                                <p className="text-(--color-text-tertiary) text-xs font-mono">
                                    Start typing to find a group.
                                </p>
                            )}
                            {joinQuery.trim() !== "" && matchingGroups.length === 0 && (
                                <p className="text-(--color-text-tertiary) text-xs font-mono">No groups match that name.</p>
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
                     <div className="flex flex-col gap-6">
                        <div className="flex flex-col gap-2">
                             <h3 className="text-(--color-text-strong) text-lg font-medium leading-tight">
                                Peers on your network
                            </h3>
                            <p className="text-(--color-text-muted) text-sm leading-normal font-light">
                                Discovered rooms broadcast via the signaling server. Join to collaborate instantly.
                            </p>
                        </div>
                        <div className="flex flex-col gap-2">
                            {discoveredRooms.length === 0 && (
                                <p className="text-(--color-text-tertiary) text-xs font-mono">No rooms discovered yet.</p>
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
                        <div className="flex flex-col gap-4 border border-(--color-border) bg-(--color-bg) p-5 rounded-sm">
                            <h4 className="text-(--color-text-strong) text-sm font-bold uppercase tracking-wider">Announce a room</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <label className="flex flex-col gap-2">
                                    <span className="text-(--color-text-muted) text-xs font-bold uppercase tracking-wider">Room name</span>
                                    <input
                                        type="text"
                                        value={localRoomName}
                                        onChange={(e) => setLocalRoomName(e.target.value)}
                                        placeholder="e.g., study-group-101"
                                        className="w-full px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors focus:ring-1 focus:ring-accent placeholder:text-(--color-text-tertiary)"
                                    />
                                </label>
                                <label className="flex flex-col gap-2">
                                    <span className="text-(--color-text-muted) text-xs font-bold uppercase tracking-wider">Your display name</span>
                                    <input
                                        type="text"
                                        value={localDisplayName}
                                        onChange={(e) => setLocalDisplayName(e.target.value)}
                                        placeholder="Your name"
                                        className="w-full px-4 py-3 border border-(--color-border-strong) bg-transparent text-(--color-text-strong) rounded-sm focus:border-accent outline-none text-sm font-mono transition-colors focus:ring-1 focus:ring-accent placeholder:text-(--color-text-tertiary)"
                                    />
                                </label>
                            </div>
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
                                className="w-fit flex items-center justify-center h-10 px-6 bg-accent text-white text-xs font-bold uppercase tracking-wider hover:bg-accent/90 transition-colors rounded-sm"
                            >
                                Join & broadcast room
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}