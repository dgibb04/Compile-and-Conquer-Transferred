import { useState } from "react"
import RoomSelector from "../RoomSelector"
import { SimpleEditor } from "../tiptap-templates/simple/simple-editor"

export default function CollaborativeEditor() {
    const [session, setSession] = useState(null)

    if (!session) {
        return <RoomSelector onJoin={setSession} />
    }

    return (
        <div className="">
            <SimpleEditor
                roomName={session.room}
                userName={session.name}
                userColor={session.color}
                onLeave={() => setSession(null)}
            />
        </div>
    )
}