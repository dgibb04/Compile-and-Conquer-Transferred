"use client"

import { useState } from "react"

export default function RoomSelector({ onJoin }) {
    const [room, setRoom] = useState("")
    const [error, setError] = useState("")

    const handleJoin = () => {
        if (!room.trim()) {
            setError("Room name is required.")
            return
        }
        setError("")
        onJoin(room.trim())
    }

    // Optional: You can fetch rooms from a server or keep a static list.
    const exampleRooms = ["lecture-notes", "study-group", "lab-1", "drafts"]

    return (
        <div className="flex flex-col gap-4 p-4 border rounded-xl max-w-sm mx-auto">
            <h2 className="text-xl font-semibold">Join a Room</h2>

            <input
                type="text"
                placeholder="Enter room name"
                className="border p-2 rounded"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
            />

            <div className="flex flex-col gap-2">
                <span className="text-sm opacity-70">Or select a room:</span>
                <div className="flex flex-wrap gap-2">
                    {exampleRooms.map((r) => (
                        <button
                            key={r}
                            onClick={() => setRoom(r)}
                            className="px-3 py-1 border rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                            {r}
                        </button>
                    ))}
                </div>
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <button
                onClick={handleJoin}
                className="bg-blue-600 text-white p-2 rounded hover:bg-blue-700"
            >
                Join
            </button>
        </div>
    )
}
