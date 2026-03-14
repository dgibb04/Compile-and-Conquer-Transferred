import { useState, useEffect } from "react"
import { SimpleEditor } from "../tiptap-templates/simple/simple-editor"
import { useNavigation } from "../../context/NavigationContext"
import { API_BASE_URL } from "../../api/config"
import { WebrtcProvider } from "y-webrtc"
import * as Y from "yjs"

export default function CollaborativeEditor() {
    const { 
        editorSession, 
        setEditorSession, 
        currentParams, 
        currentUser,
        navigateTo
    } = useNavigation()

    const [localSession, setLocalSession] = useState(null)
    // Initialize loading state based on URL params to avoid flicker
    const [isLoading, setIsLoading] = useState(() => {
        const params = new URLSearchParams(window.location.search);
        return params.has("fileId") || params.has("groupId") || params.has("room");
    })
    const [initialContent, setInitialContent] = useState(null)
    const [fileMetadata, setFileMetadata] = useState(null)

    const activeSession = editorSession || localSession
    
    // Extract params
    const fileId = currentParams ? currentParams.get("fileId") : null
    const groupId = currentParams ? currentParams.get("groupId") : null
    const roomId = currentParams ? currentParams.get("room") : null

    useEffect(() => {
        async function initSession() {
            if (fileId) {
                // File Mode
                setIsLoading(true);
                try {
                    const response = await fetch(`${API_BASE_URL}/api/files/${fileId}`, {
                        credentials: "include"
                    });
                    if (!response.ok) throw new Error("Failed to load file");
                    
                    const data = await response.json();
                    
                    let textContent = "";
                    if (data.file && data.file.data && data.file.data.data) {
                        textContent = new TextDecoder().decode(
                            new Uint8Array(data.file.data.data)
                        );
                    } else if (data.content) {
                        textContent = data.content;
                    }

                    setInitialContent(textContent);
                    setFileMetadata(data.file);

                    const sessionPayload = {
                        room: `file_${fileId}`, 
                        name: currentUser?.full_name || "Guest",
                        color: "#" + Math.floor(Math.random()*16777215).toString(16),
                        isFileMode: true 
                    };
                    
                    setLocalSession(sessionPayload);
                    setEditorSession(sessionPayload);

                } catch (error) {
                    console.error("Error loading file:", error);
                    alert("Could not load file. It may be private or deleted.");
                } finally {
                    setIsLoading(false);
                }
            } else if (groupId) {
                // Group Mode
                setIsLoading(true);
                try {
                     const response = await fetch(`${API_BASE_URL}/api/groups/${groupId}`, { credentials: "include" });
                     if(!response.ok) throw new Error("Group not found");
                     const data = await response.json();
                     
                     const group = data.group || data;

                     const sessionPayload = {
                        room: group.id, // Use group ID as room
                        name: currentUser?.full_name || "Guest",
                        color: "#" + Math.floor(Math.random()*16777215).toString(16),
                        groupName: group.name,
                     };
                     setLocalSession(sessionPayload);
                     setEditorSession(sessionPayload);
                } catch (err) {
                    console.error(err);
                    alert("Failed to join group session.");
                } finally {
                    setIsLoading(false);
                }
            } else if (roomId) {
                // Peer/Public Room Mode
                setIsLoading(true);
                const sessionPayload = {
                    room: roomId,
                    name: currentUser?.full_name || "Guest",
                    color: "#" + Math.floor(Math.random()*16777215).toString(16),
                };
                setLocalSession(sessionPayload);
                setEditorSession(sessionPayload);
                setIsLoading(false);
            }
        }
        
        // Only trigger initialization if we have params
        if (fileId || groupId || roomId) {
             initSession();
        }
    }, [fileId, groupId, roomId, currentUser, setEditorSession]);

    // Enforce valid URL for active sessions
    useEffect(() => {
        if (activeSession && !fileId && !groupId && !roomId) {
            const params = new URLSearchParams();
            if (activeSession.isFileMode) {
                const id = activeSession.room.replace(/^file_/, "");
                params.set("fileId", id);
            } else if (activeSession.groupName && !isNaN(activeSession.room)) {
                 // Heuristic: If it has groupName and room is numeric (likely ID), use groupId
                 params.set("groupId", activeSession.room);
            } else {
                params.set("room", activeSession.room);
            }
            const newUrl = `/editor?${params.toString()}`;
            window.history.replaceState(null, "", newUrl);
        }
    }, [activeSession, fileId, groupId, roomId]);
    
    /*
    const handleSave = async (contentHtml) => {
        if (!fileId) return;

        try {
            await fetch(`${API_BASE_URL}/api/files/${fileId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                    content: contentHtml, 
                })
            });
            alert("File saved successfully!");
        } catch (error) {
            console.error("Failed to save:", error);
            alert("Failed to save changes.");
        }
    }
    */
    
    /*
    const handleJoin = (payload) => {
        setLocalSession(payload)
        setEditorSession(payload)
        
        // Update URL to reflect key param
        const newUrl = `/editor?room=${encodeURIComponent(payload.room)}`;
        window.history.pushState(null, "", newUrl);
    }
        */

    const handleLeave = () => {
        setLocalSession(null)
        setEditorSession(null)
        setInitialContent(null)
        setFileMetadata(null)
        
        if (window.history.length > 1) {
            window.history.back()
        } else {
            navigateTo("home")
        }
    }

    const sessionTitle = fileMetadata 
        ? `Editing: ${fileMetadata.filename}`
        : activeSession?.groupName
            ? `Group: ${activeSession.groupName}`
            : activeSession
                ? `Public Editor: ${activeSession.room}`
                : "";

    useEffect(() => {
        if (!activeSession?.room || activeSession?.isFileMode) {
            return;
        }

        const signalingUrl = import.meta.env.VITE_SIGNALING_URL || "ws://localhost:4444";
        const ydoc = new Y.Doc();
        const provider = new WebrtcProvider("c2c-group-discovery", ydoc, {
            signaling: [signalingUrl],
            peerOpts: {
                config: {
                    iceServers: [
                        { urls: "stun:stun.l.google.com:19302" },
                        { urls: "stun:stun1.l.google.com:19302" },
                        { urls: "stun:stun2.l.google.com:19302" },
                    ],
                },
            },
        });

        provider.awareness.setLocalStateField("rooms", [
            {
                id: String(activeSession.room),
                name: activeSession.groupName || String(activeSession.room),
            },
        ]);

        return () => {
            try {
                provider.awareness.setLocalStateField("rooms", []);
            } catch (_) {
                // Ignore awareness teardown race.
            }
            provider.destroy();
            ydoc.destroy();
        };
    }, [activeSession?.room, activeSession?.groupName, activeSession?.isFileMode]);

    if (isLoading) {
        return <div className="p-10 text-center">Loading...</div>;
    }

    // If no active session and not loading, we shouldn't be here (or load failed)
    if (!activeSession) {
        // Double check params existence to avoid premature redirect on mount
        const params = new URLSearchParams(window.location.search);
        const hasParams = params.has("fileId") || params.has("groupId") || params.has("room");

        if (!hasParams) {
             // Redirect to home if user landed on /editor without context
             setTimeout(() => navigateTo("home"), 0);
             return null;
        }

        // If hasParams but activeSession is null and not loading, it usually means 
        // 1. Initial render before effect (but isLoading init handles this)
        // 2. Load failed
        // We can show a generic error or fallback
        return (
            <div className="p-10 text-center">
                 <p>Unable to load editor session.</p>
                 <button onClick={handleLeave} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded">
                     Go Back
                 </button>
            </div>
        );
    }

    return (
        <div className="">
            <SimpleEditor
                roomName={activeSession?.room}
                userName={activeSession?.name}
                userColor={activeSession?.color}
                title={sessionTitle}
                onLeave={handleLeave}
                groupId={activeSession?.groupName ? activeSession.room : null}
                initialContent={initialContent}
                //onSave={activeSession?.isFileMode ? handleSave : null}
            />
        </div>
    )
}
