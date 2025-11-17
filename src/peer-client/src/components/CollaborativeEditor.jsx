"use client"

import { useState } from "react"
import RoomSelector from "./RoomSelector"
import { SimpleEditor } from "./tiptap-templates/simple/simple-editor"

export default function CollaborativeEditor() {
    const [room, setRoom] = useState(null)

    if (!room) {
        return <RoomSelector onJoin={setRoom} />
    }

    return (
        <div className="mt-6">
            <SimpleEditor
                roomName={room}
                onLeave={() => setRoom(null)}
            />
        </div>
    )
}
