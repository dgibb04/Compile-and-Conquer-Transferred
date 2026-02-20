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
}