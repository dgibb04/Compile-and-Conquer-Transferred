/*

import { SimpleEditor } from "./tiptap-templates/simple/simple-editor"

export default function EditorPage() {
    
    return <SimpleEditor />
    
}
*/

"use client"

import { useState } from "react"
import RoomSelector from "./RoomSelector"
import { SimpleEditor } from "./tiptap-templates/simple/simple-editor"

export default function CollaborativeEditor() {
    const [room, setRoom] = useState(null)

    if (!room) {
        return <RoomSelector onJoin={(roomName) => setRoom(roomName)} />
    }

    return (
        <div className="mt-6">
            <p className="text-center opacity-70 mb-4">
                Connected to room: <strong>{room}</strong>
            </p>
            <SimpleEditor roomName={room} />
        </div>
    )
}
