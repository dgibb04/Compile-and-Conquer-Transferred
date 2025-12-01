import { useEffect, useState } from "react"
import { useNavigation } from "../context/NavigationContext"

export default function RoomSelector({ onJoin }) {
    const [room, setRoom] = useState("")
    const [name, setName] = useState("")
    const [error, setError] = useState("")
    const { currentUser } = useNavigation()

    useEffect(() => {
        if (!currentUser || name) return;
        const displayName = currentUser.full_name || currentUser.name || currentUser.email || "Member";
        setName(displayName);
    }, [currentUser, name]);

    const handleJoin = () => {
        if (!room.trim()) return setError("Room name is required.")
        if (!name.trim()) return setError("Name is required.")

        const color = randomColor()

        setError("")
        const trimmedRoom = room.trim()
        onJoin({ room: trimmedRoom, name: name.trim(), color, groupName: trimmedRoom })
    }

    function randomColor() {
        const hue = Math.floor(Math.random() * 360)
        return `hsl(${hue}, 80%, 70%)`
    }

    // Fetch public rooms instead?
    const exampleRooms = ["lecture-notes", "study-group", "lab-1", "drafts"]

    return (
        <div
            className="relative flex min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg)"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="flex flex-col items-center justify-start flex-1 px-4 sm:px-10 md:px-20 lg:px-40 py-6 md:py-10">
                <div className="w-full max-w-md bg-transparent flex flex-col py-5">

                    <h2 className="text-(--color-text) text-2xl sm:text-[28px] font-bold leading-tight text-center pb-3 pt-2">
                        Join a Room to Start Editing
                    </h2>
                    <p className="text-red-500 text-sm text-center pt-1">
                        ** This is just a temporary way to connect to peers to test the text editor **
                    </p>

                    {/* NAME FIELD */}
                    <div className="flex flex-col gap-2 px-2 sm:px-4 py-3">
                        <label className="flex flex-col w-full">
                            <p className="text-(--color-text) text-base font-medium pb-2">
                                Your Name
                            </p>
                            <input
                                type="text"
                                placeholder="Enter your name"
                                className="form-input w-full rounded-lg border border-(--color-border)
                                    bg-(--color-bg) text-(--color-text)
                                    placeholder:text-(--color-text-muted)
                                    focus:outline-none focus:border-(--color-border)
                                    h-12 sm:h-14 p-3 text-base"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </label>
                    </div>

                    {/* ROOM FIELD */}
                    <div className="flex flex-col gap-2 px-2 sm:px-4 py-3">
                        <label className="flex flex-col w-full">
                            <p className="text-(--color-text) text-base font-medium pb-2">
                                Room Name
                            </p>
                            <input
                                type="text"
                                placeholder="Enter room name"
                                className="form-input w-full rounded-lg border border-(--color-border)
                                    bg-(--color-bg) text-(--color-text)
                                    placeholder:text-(--color-text-muted)
                                    focus:outline-none focus:border-(--color-border)
                                    h-12 sm:h-14 p-3 text-base"
                                value={room}
                                onChange={(e) => setRoom(e.target.value)}
                            />
                        </label>
                    </div>

                    {/* EXAMPLE ROOMS */}
                    <p className="text-(--color-text-muted) text-sm text-center pt-2">
                        Or choose a room
                    </p>

                    <div className="flex flex-wrap justify-center gap-3 px-4 py-4">
                        {exampleRooms.map((r) => (
                            <button
                                key={r}
                                onClick={() => setRoom(r)}
                                className="flex-1 min-w-[120px] sm:min-w-40 rounded-lg h-12 sm:h-14
                                    bg-(--color-bg-button) text-(--color-text)
                                    text-sm font-bold tracking-wide hover:opacity-90 transition"
                            >
                                {r}
                            </button>
                        ))}
                    </div>

                    {/* ERROR */}
                    {error && (
                        <p className="text-red-500 text-sm text-center pt-1">
                            {error}
                        </p>
                    )}

                    {/* JOIN BUTTON */}
                    <div className="flex px-2 sm:px-4 py-4">
                        <button
                            onClick={handleJoin}
                            className="flex items-center justify-center rounded-lg h-12 sm:h-14 w-full
                                bg-(--color-bg-button-primary) text-(--color-text-on-primary)
                                text-sm font-bold tracking-wide hover:opacity-90 transition"
                        >
                            Join Room
                        </button>
                    </div>

                </div>
            </div>
        </div>
    )
}
