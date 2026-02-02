import { useState } from "react"
import RoomSelector from "../RoomSelector"
import { SimpleEditor } from "../tiptap-templates/simple/simple-editor"
import { useNavigation } from "../../context/NavigationContext"

export default function CollaborativeEditor() {
    const { editorSession, setEditorSession } = useNavigation()
    const [localSession, setLocalSession] = useState(null)

    const activeSession = editorSession || localSession
    const sessionTitle = activeSession?.groupName
        ? `Group: ${activeSession.groupName}`
        : activeSession
        ? `Public Editor: ${activeSession.room}`
        : ""

    const handleJoin = (payload) => {
        setLocalSession(payload)
        setEditorSession(payload)
    }

    const handleLeave = () => {
        setLocalSession(null)
        setEditorSession(null)
    }

    if (!activeSession) {
        return <RoomSelector onJoin={handleJoin} />
    }

    return (
        <div className="">
            <SimpleEditor
                roomName={activeSession.room}
                userName={activeSession.name}
                userColor={activeSession.color}
                title={sessionTitle}
                onLeave={handleLeave}
                groupId={activeSession?.groupName ? activeSession.room : null}
            />
        </div>
    )
}
