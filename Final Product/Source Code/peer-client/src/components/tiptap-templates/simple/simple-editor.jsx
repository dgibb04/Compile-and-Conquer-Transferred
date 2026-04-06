import { WebrtcProvider } from "y-webrtc"
import Collaboration from '@tiptap/extension-collaboration'
import { getYDoc } from "../../../lib/ydoc"
import CollaborationCaret from '@tiptap/extension-collaboration-caret'

import { useEffect, useRef, useState, useMemo } from "react"
import { EditorContent, EditorContext } from "@tiptap/react"
import { Editor } from '@tiptap/core'
import { useNavigation } from "../../../context/NavigationContext"
import { API_BASE_URL } from "@/api/config"

// --- Tiptap Core Extensions ---
import { StarterKit } from "@tiptap/starter-kit"
import { Image } from "@tiptap/extension-image"
import { TaskItem, TaskList } from "@tiptap/extension-list"
import { TextAlign } from "@tiptap/extension-text-align"
import { Typography } from "@tiptap/extension-typography"
import { Highlight } from "@tiptap/extension-highlight"
import { Subscript } from "@tiptap/extension-subscript"
import { Superscript } from "@tiptap/extension-superscript"
import { Selection } from "@tiptap/extensions"

// --- UI Primitives ---
import { Button } from "@/components/tiptap-ui-primitive/button"
import { Spacer } from "@/components/tiptap-ui-primitive/spacer"
import {
    Toolbar,
    ToolbarGroup,
    ToolbarSeparator,
} from "@/components/tiptap-ui-primitive/toolbar"

// --- Tiptap Node ---
import { ImageUploadNode } from "@/components/tiptap-node/image-upload-node/image-upload-node-extension"
import { HorizontalRule } from "@/components/tiptap-node/horizontal-rule-node/horizontal-rule-node-extension"
import "@/components/tiptap-node/blockquote-node/blockquote-node.scss"
import "@/components/tiptap-node/code-block-node/code-block-node.scss"
import "@/components/tiptap-node/horizontal-rule-node/horizontal-rule-node.scss"
import "@/components/tiptap-node/list-node/list-node.scss"
import "@/components/tiptap-node/image-node/image-node.scss"
import "@/components/tiptap-node/heading-node/heading-node.scss"
import "@/components/tiptap-node/paragraph-node/paragraph-node.scss"

// --- Tiptap UI ---
import { HeadingDropdownMenu } from "@/components/tiptap-ui/heading-dropdown-menu"
import { ImageUploadButton } from "@/components/tiptap-ui/image-upload-button"
import { ListDropdownMenu } from "@/components/tiptap-ui/list-dropdown-menu"
import { BlockquoteButton } from "@/components/tiptap-ui/blockquote-button"
import { CodeBlockButton } from "@/components/tiptap-ui/code-block-button"
import {
    ColorHighlightPopover,
    ColorHighlightPopoverContent,
    ColorHighlightPopoverButton,
} from "@/components/tiptap-ui/color-highlight-popover"
import {
    LinkPopover,
    LinkContent,
    LinkButton,
} from "@/components/tiptap-ui/link-popover"
import { MarkButton } from "@/components/tiptap-ui/mark-button"
import { TextAlignButton } from "@/components/tiptap-ui/text-align-button"
import { UndoRedoButton } from "@/components/tiptap-ui/undo-redo-button"

// --- Icons ---
import { ArrowLeftIcon } from "@/components/icons/arrow-left-icon"
import { HighlighterIcon } from "@/components/icons/highlighter-icon"
import { LinkIcon } from "@/components/icons/link-icon"

// --- Hooks ---
import { useIsBreakpoint } from "@/hooks/use-is-breakpoint"
import { useCursorVisibility } from "@/hooks/use-cursor-visibility"

// --- Lib ---
import { handleImageUpload, MAX_FILE_SIZE } from "@/lib/tiptap-utils"

// --- Styles ---
import "@/components/tiptap-templates/simple/simple-editor.scss"

import { ActiveUsersDropdown } from "../../ActiveUsersDropdown"

const signalingUrl = import.meta.env.VITE_SIGNALING_URL || "ws://localhost:4444"
const turnUrl = import.meta.env.VITE_TURN_URL
const turnUsername = import.meta.env.VITE_TURN_UN
const turnPassword = import.meta.env.VITE_TURN_PW

const MainToolbarContent = ({
    onHighlighterClick,
    onLinkClick,
    isMobile,
    peers,
    onLeave,
    providerRef,
    onSave,
    editor,
}) => {
    return (
        <>
            {/*
            <Button
                className="flex-none min-w-max"
                onClick={() => {
                    providerRef.current?.destroy()
                    onLeave()
                }}
            >
                Back
            </Button>
            */}
            <Spacer />
            <ToolbarGroup>
                <UndoRedoButton action="undo" />
                <UndoRedoButton action="redo" />
            </ToolbarGroup>
            <ToolbarSeparator />
            <ToolbarGroup>
                <HeadingDropdownMenu levels={[1, 2, 3, 4]} portal={isMobile} />
                <ListDropdownMenu types={["bulletList", "orderedList", "taskList"]} portal={isMobile} />
                <BlockquoteButton />
                <CodeBlockButton />
            </ToolbarGroup>
            <ToolbarSeparator />
            <ToolbarGroup>
                <MarkButton type="bold" />
                <MarkButton type="italic" />
                <MarkButton type="strike" />
                <MarkButton type="code" />
                <MarkButton type="underline" />
                {!isMobile ? (
                    <ColorHighlightPopover />
                ) : (
                    <ColorHighlightPopoverButton onClick={onHighlighterClick} />
                )}
                {!isMobile ? <LinkPopover /> : <LinkButton onClick={onLinkClick} />}
            </ToolbarGroup>
            <ToolbarSeparator />
            <ToolbarGroup>
                <MarkButton type="superscript" />
                <MarkButton type="subscript" />
            </ToolbarGroup>
            <ToolbarSeparator />
            <ToolbarGroup>
                <TextAlignButton align="left" />
                <TextAlignButton align="center" />
                <TextAlignButton align="right" />
                <TextAlignButton align="justify" />
            </ToolbarGroup>
            <ToolbarSeparator />
            <ToolbarGroup>
                <ImageUploadButton text="Add" />
            </ToolbarGroup>
            <Spacer />
            <ToolbarGroup>
                <ActiveUsersDropdown peers={peers} portal={isMobile} />
            </ToolbarGroup>
        </>
    );
}

const MobileToolbarContent = ({
    type,
    onBack
}) => (
    <>
        <ToolbarGroup>
            <Button data-style="ghost" onClick={onBack}>
                <ArrowLeftIcon className="tiptap-button-icon" />
                {type === "highlighter" ? (
                    <HighlighterIcon className="tiptap-button-icon" />
                ) : (
                    <LinkIcon className="tiptap-button-icon" />
                )}
            </Button>
        </ToolbarGroup>

        <ToolbarSeparator />

        {type === "highlighter" ? (
            <ColorHighlightPopoverContent />
        ) : (
            <LinkContent />
        )}
    </>
)

export function SimpleEditor({ roomName, userName, userColor, onLeave, title, groupId, initialContent }) {
    const isMobile = useIsBreakpoint()
    const [mobileView, setMobileView] = useState("main")
    const toolbarRef = useRef(null)

    const [editor, setEditor] = useState(null)
    const [peers, setPeers] = useState([])
    const { setEditorPeers } = useNavigation()
    const [groupFiles, setGroupFiles] = useState([])
    const [showGroupFiles, setShowGroupFiles] = useState(false)
    const [fileBusy, setFileBusy] = useState(false)
    const [activePopup, setActivePopup] = useState(null)
    const [fileMeta, setFileMeta] = useState({
        courseId: "",
        projectId: "",
        tags: [],
        currentTag: "",
    })
    const localFileInputRef = useRef(null)

    const isGroupSession = !!groupId

    const safeUserColor = useMemo(() => {
        return userColor || `hsl(${Math.floor(Math.random() * 360)}, 85%, 55%)`;
    }, [userColor])

    const supportedExtensions = [
        "txt",
        "md",
        "html",
        "json",
        "js",
        "jsx",
        "ts",
        "tsx",
        "c",
        "h",
        "cpp",
        "hpp",
        "cc",
        "java",
        "py",
        "rb",
        "go",
        "rs",
        "php",
        "swift",
        "kt",
        "sql",
        "sh",
        "bash",
        "zsh",
        "yml",
        "yaml",
        "xml",
        "css",
        "scss",
    ]
    const supportedGroupOpenExtensions = new Set(supportedExtensions)
    const supportedExtensionsLabel = supportedExtensions.join(", ")

    const getExportPayload = (format, editorInstance) => {
        if (!editorInstance) return ""
        if (format === "html") return editorInstance.getHTML()
        if (format === "json") return JSON.stringify(editorInstance.getJSON(), null, 2)
        return editorInstance.getText()
    }

    const escapeHtml = (input) =>
        input
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;")

    const handleAddTag = () => {
        const tag = fileMeta.currentTag.trim().toLowerCase()
        if (!tag || fileMeta.tags.includes(tag)) return
        setFileMeta((prev) => ({
            ...prev,
            tags: [...prev.tags, tag],
            currentTag: "",
        }))
    }

    const handleRemoveTag = (tagToRemove) => {
        setFileMeta((prev) => ({
            ...prev,
            tags: prev.tags.filter((tag) => tag !== tagToRemove),
        }))
    }

    const applyContentToEditor = (format, content, editorInstance) => {
        if (!editorInstance) return
        if (format === "json") {
            try {
                editorInstance.commands.setContent(JSON.parse(content))
                return
            } catch (err) {
                console.error("Failed to parse JSON editor file:", err)
            }
        }
        const safeHtml = `<p>${escapeHtml(content).replace(/\n/g, "<br/>")}</p>`
        editorInstance.commands.setContent(format === "html" ? content : safeHtml)
    }

    const safePrompt = (message, defaultValue) => {
        try {
            if (typeof window?.prompt !== "function") return defaultValue
            return window.prompt(message, defaultValue)
        } catch (err) {
            console.warn("Prompt unavailable, using default:", err?.message || err)
            return defaultValue
        }
    }

    const promptForFormat = () => {
        const input = safePrompt(`Save format: ${supportedExtensionsLabel}`, "txt")
        if (!input) return null
        const format = input.trim().toLowerCase()
        if (!supportedExtensions.includes(format)) {
            window.alert(`Unsupported format. Use one of: ${supportedExtensionsLabel}.`)
            return null
        }
        return format
    }

    const downloadFile = async (filename, content, type = "text/plain") => {
        if (window?.ccLocal?.system?.saveTextFile) {
            const extension = filename.split(".").pop()?.toLowerCase() || "txt"
            const result = await window.ccLocal.system.saveTextFile({
                defaultName: filename,
                content: String(content),
                extension,
            })
            if (result?.canceled) return
            return
        }

        const blob = new Blob([content], { type })
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement("a")
        anchor.href = url
        anchor.download = filename
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        URL.revokeObjectURL(url)
    }

    const saveLocal = async () => {
        if (!editor) return
        const format = promptForFormat()
        if (!format) return
        const defaultName = `editor-${roomName}.${format}`
        const filename = safePrompt("Filename", defaultName)
        if (!filename) return
        const payload = getExportPayload(format, editor)
        const mime =
            format === "html"
                ? "text/html"
                : format === "json"
                ? "application/json"
                : "text/plain"
        try {
            await downloadFile(filename, payload, mime)
        } catch (err) {
            console.error("Failed to save local file:", err)
            window.alert(err?.message || "Failed to save local file.")
        }
    }

    const saveGroup = async () => {
        if (!editor) return
        if (!isGroupSession) {
            window.alert("Save to group is only available inside a group session.")
            return
        }
        const format = promptForFormat()
        if (!format) return
        const defaultName = `group-${roomName}.${format}`
        const filename = safePrompt("Filename", defaultName)
        if (!filename) return
        const payload = getExportPayload(format, editor)
        const mime =
            format === "html"
                ? "text/html"
                : format === "json"
                ? "application/json"
                : "text/plain"

        const attemptUpload = async (allowOverwrite) => {
            const blob = new Blob([payload], { type: mime })
            const formData = new FormData()
            formData.append("file", blob, filename)
            formData.append("visibility", "group")
            formData.append("groupId", groupId)
            if (fileMeta.courseId) formData.append("courseId", fileMeta.courseId)
            if (fileMeta.projectId) formData.append("projectId", fileMeta.projectId)
            if (fileMeta.tags.length > 0) formData.append("tags", fileMeta.tags.join(","))
            if (allowOverwrite) formData.append("overwrite", "true")

            const response = await fetch(`${API_BASE_URL}/api/files/upload`, {
                method: "POST",
                body: formData,
                credentials: "include",
            })
            return response
        }

        setFileBusy(true)
        try {
            let response = await attemptUpload(false)
            if (response.status === 409) {
                const overwrite = window.confirm(
                    "A file with this name already exists in the group. Overwrite it?"
                )
                if (!overwrite) {
                    setFileBusy(false)
                    return
                }
                response = await attemptUpload(true)
            }
            if (!response.ok) {
                const errorText = await response.text().catch(() => "")
                let errorData = null
                try {
                    errorData = errorText ? JSON.parse(errorText) : null
                } catch {
                    errorData = null
                }
                const baseMessage = errorData?.error || errorData?.message || errorText || "Failed to upload file"
                if (response.status === 401) {
                    throw new Error(`Not authenticated in this client (${response.status}). Please log in again.`)
                }
                throw new Error(`${baseMessage} (${response.status})`)
            }
            setShowGroupFiles(true)
            await loadGroupFiles()
        } catch (err) {
            console.error("Failed to save group file:", err)
            window.alert(err.message || "Failed to save to group.")
        } finally {
            setFileBusy(false)
        }
    }

    const loadGroupFiles = async () => {
        if (!isGroupSession) return
        try {
            const response = await fetch(`${API_BASE_URL}/api/groups/${groupId}/files`, {
                credentials: "include",
            })
            if (!response.ok) return
            const data = await response.json()
            setGroupFiles(data || [])
        } catch (err) {
            console.error("Failed to load group files:", err)
        }
    }

    const openLocalFile = () => {
        localFileInputRef.current?.click()
    }

    const handleLocalFileChange = async (event) => {
        const file = event.target.files?.[0]
        if (!file || !editor) return
        const extension = file.name.split(".").pop()?.toLowerCase() || "txt"
        if (!supportedExtensions.includes(extension)) {
            window.alert(`Unsupported file format. Supported: ${supportedExtensionsLabel}.`)
            return
        }
        const content = await file.text()
        applyContentToEditor(extension, content, editor)
        event.target.value = ""
    }

    const openGroupFile = async (file) => {
        if (!file || !editor) return
        const extension = file.filename.split(".").pop()?.toLowerCase() || "txt"
        if (!supportedGroupOpenExtensions.has(extension)) {
            window.alert(`Unsupported group file format for editor open. Supported: ${supportedExtensionsLabel}.`)
            return
        }
        setFileBusy(true)
        try {
            const response = await fetch(`${API_BASE_URL}/api/files/${file.id}`, {
                credentials: "include",
            })
            if (!response.ok) {
                throw new Error("Failed to download file")
            }
            const blob = await response.blob()
            const content = await blob.text()
            applyContentToEditor(extension, content, editor)
        } catch (err) {
            console.error("Failed to open group file:", err)
            window.alert(err.message || "Failed to open file.")
        } finally {
            setFileBusy(false)
        }
    }

    const ydocRef = useRef(null)
    const providerRef = useRef(null)
    const editorReady = Boolean(editor && !editor.isDestroyed && editor.view)

    useEffect(() => {
        if (providerRef.current) return;

        const ydoc = getYDoc(roomName)
        ydocRef.current = ydoc

        const validIceServers = [
            {
                urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']
            }
        ];

        if (turnUrl) {
            validIceServers.push({
                urls: turnUrl,
                username: turnUsername,
                credential: turnPassword
            });
        }

        const provider = new WebrtcProvider(roomName, ydoc, {
            signaling: [signalingUrl],
            peerOpts: {
                config: {
                    iceServers: validIceServers
                }
            }
        })
        providerRef.current = provider;

        provider.awareness.setLocalStateField("user", {
            name: userName,
            color: safeUserColor,
        })

        const updatePeers = () => {
            const states = Array.from(provider.awareness.getStates().values())
            setPeers(states.map(s => s.user).filter(Boolean))
            setEditorPeers(states.map(s => s.user).filter(Boolean))
        }

        provider.awareness.on("change", updatePeers)
        updatePeers()

        const instance = new Editor({
            immediatelyRender: false,
            editorProps: {
                attributes: {
                    autocomplete: "off",
                    autocorrect: "off",
                    autocapitalize: "off",
                    "aria-label": "Main content area, start typing to enter text.",
                    class: "simple-editor",
                },
            },
            extensions: [
                StarterKit.configure({
                    horizontalRule: false,
                    link: {
                        openOnClick: false,
                        enableClickSelection: true,
                    },
                    undoRedo: false,
                }),
                HorizontalRule,
                TextAlign.configure({ types: ["heading", "paragraph"] }),
                TaskList,
                TaskItem.configure({ nested: true }),
                Highlight.configure({ multicolor: true }),
                Image,
                Typography,
                Superscript,
                Subscript,
                Selection,
                ImageUploadNode.configure({
                    accept: "image/*",
                    maxSize: MAX_FILE_SIZE,
                    limit: 3,
                    upload: handleImageUpload,
                    onError: (error) => console.error("Upload failed:", error),
                }),
                Collaboration.configure({
                    document: ydoc,
                    field: "content",
                }),
                CollaborationCaret.configure({
                    provider,
                    user: {
                        name: userName,
                        color: safeUserColor,
                    },
                }),
            ],
        })

        setEditor(instance);

        return () => {
            provider.awareness.off("change", updatePeers)
            provider.destroy();
            instance.destroy();
            setEditor(null)
            setEditorPeers([]);
            providerRef.current = null;
        };
    }, [roomName, setEditorPeers, userName, safeUserColor]);

    useEffect(() => {
        if (!isMobile && mobileView !== "main") {
            setMobileView("main")
        }
    }, [isMobile, mobileView])

    useEffect(() => {
        if (!activePopup) return
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setActivePopup(null)
            }
        }
        window.addEventListener("keydown", handleKeyDown)
        return () => window.removeEventListener("keydown", handleKeyDown)
    }, [activePopup])

    useEffect(() => {
        if (editor && initialContent) {
            editor.commands.setContent(initialContent)
        }
    }, [editor, initialContent])

    useEffect(() => {
        if (!editor || roomName !== "public-demo") return

        const triggerReset = () => {
            if (window.confirm("Dev Action: Do you want to reset the public demo room content?")) {
                const sampleContent = `
                    <h1>Welcome to the Real-Time Collaborative Editor Demo</h1>
                    <p>This is a live, peer-to-peer editing session where multiple users can type simultaneously without conflicts. Try typing, formatting text, or adding lists to see changes reflect instantly across all connected peers.</p>
                    <ul>
                        <li><strong>Rich Text Formatting:</strong> Bold, italic, highlights, code blocks.</li>
                        <li><strong>Real-Time Sync:</strong> Powered by WebRTC and Yjs (CRDT).</li>
                        <li><strong>Offline Resilient:</strong> Reconnects and syncs seamlessly.</li>
                    </ul>
                    <p>Feel free to mess around! This space is public and resets periodically.</p>
                `;
                editor.commands.setContent(sampleContent, true)
            }
        }

        const handleDevReset = (e) => {
            // Secret dev shortcut: Ctrl + Alt + Shift + D
            if (e.ctrlKey && e.altKey && e.shiftKey && e.code === "KeyD") {
                e.preventDefault()
                triggerReset()
            }
        }

        let tapCount = 0
        let tapTimeout = null

        const handleTouchReset = () => {
            tapCount++
            if (tapCount >= 5) {
                tapCount = 0
                triggerReset()
            }
            clearTimeout(tapTimeout)
            tapTimeout = setTimeout(() => {
                tapCount = 0
            }, 400) // Reset count if taps are more than 400ms apart
        }
        
        window.addEventListener("keydown", handleDevReset)
        window.addEventListener("touchstart", handleTouchReset)

        return () => {
            window.removeEventListener("keydown", handleDevReset)
            window.removeEventListener("touchstart", handleTouchReset)
            clearTimeout(tapTimeout)
        }
    }, [editor, roomName])

    const headerTitle = title || `Editor • ${roomName}`

    return (
        <div className="simple-editor-wrapper">
            <div className="simple-editor-shell">
                <div className="simple-editor-header flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 -ml-4 sm:ml-0">
                    <div className="w-full sm:w-auto overflow-hidden text-left">
                        {/*<p className="simple-editor-kicker">Collaborative Editor - Room: {roomName}</p>*/}
                        <h2 className="simple-editor-title truncate w-full">{headerTitle}</h2>
                    </div>
                    <div className="simple-editor-header-actions flex flex-wrap w-full sm:w-auto justify-start sm:justify-end gap-2">
                        <button
                            className="flex flex-none items-center justify-center rounded-lg h-9 sm:h-10 px-3 sm:px-4 bg-(--color-bg-subtle) border border-(--color-border) hover:border-(--color-border-strong) text-(--color-text) text-xs sm:text-sm font-bold hover:bg-(--color-bg-hover) transition-all whitespace-nowrap shadow-sm"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => setActivePopup("file")}
                            disabled={!editor}
                        >
                            File Ops
                        </button>
                        {isGroupSession && (
                            <button
                                className="flex flex-none items-center justify-center rounded-lg h-9 sm:h-10 px-3 sm:px-4 bg-(--color-bg-subtle) border border-(--color-border) hover:border-(--color-border-strong) text-(--color-text) text-xs sm:text-sm font-bold hover:bg-(--color-bg-hover) transition-all whitespace-nowrap shadow-sm"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => setActivePopup("metadata")}
                            >
                                Metadata
                            </button>
                        )}
                        <button className="flex flex-none items-center justify-center rounded-lg h-9 sm:h-10 px-3 sm:px-4 bg-(--color-bg-subtle) border border-(--color-border) hover:border-(--color-border-strong) text-(--color-text) text-xs sm:text-sm font-bold hover:bg-(--color-bg-hover) transition-all whitespace-nowrap shadow-sm" onMouseDown={(e) => e.preventDefault()} onClick={onLeave}>
                            Leave
                        </button>
                    </div>
                </div>
                <input
                    ref={localFileInputRef}
                    type="file"
                    className="hidden"
                    accept={supportedExtensions.map((ext) => `.${ext}`).join(",")}
                    onChange={handleLocalFileChange}
                />
                {/* Group Files Section */}
                {showGroupFiles && isGroupSession && (
                    <div className="flex flex-col gap-2 rounded-lg border border-(--color-border) bg-(--color-bg) p-4 shadow-sm mx-4">
                        <div className="flex items-center justify-between">
                            <p className="text-(--color-text) text-sm font-semibold">Group Files</p>
                            <button
                                className="text-(--color-text-muted) text-xs hover:text-(--color-text) transition-colors"
                                onClick={() => setShowGroupFiles(false)}
                            >
                                ✕ Close
                            </button>
                        </div>
                        {groupFiles.length === 0 ? (
                            <p className="text-(--color-text-muted) text-sm">No group files yet.</p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {groupFiles.map((file) => {
                                    const extension = file.filename.split(".").pop()?.toLowerCase() || "txt"
                                    const supported = supportedGroupOpenExtensions.has(extension)
                                    return (
                                    <button
                                        key={file.id}
                                        type="button"
                                        onClick={() => openGroupFile(file)}
                                        className="flex items-center justify-between rounded-lg border border-(--color-border) bg-(--color-bg-button) px-3 py-2 text-(--color-text) text-sm hover:bg-(--color-bg-button-hover) transition-colors"
                                        disabled={fileBusy || !supported}
                                        title={
                                            supported
                                                ? "Open this file in the editor"
                                                : `Unsupported for editor open (${supportedExtensionsLabel})`
                                        }
                                    >
                                        <span className="truncate mr-2">{file.filename}</span>
                                        <span className="text-xs text-(--color-text-muted) whitespace-nowrap">
                                            {!supported ? "Unsupported" : fileBusy ? 'Loading...' : 'Open'}
                                        </span>
                                    </button>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                )}

                {activePopup && (
                    <div
                        className="simple-editor-modal"
                        role="dialog"
                        aria-modal="true"
                        onClick={() => setActivePopup(null)}
                    >
                        <div
                            className="simple-editor-modal-card"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="simple-editor-modal-header">
                                <div>
                                    <p className="simple-editor-modal-title">
                                        {activePopup === "file" ? "File Operations" : "Save Metadata"}
                                    </p>
                                    <p className="simple-editor-modal-subtitle">
                                        {activePopup === "file"
                                            ? "Save and open files"
                                            : "Applies to group uploads"}
                                    </p>
                                </div>
                                <button
                                    className="simple-editor-modal-close"
                                    onClick={() => setActivePopup(null)}
                                >
                                    Close
                                </button>
                            </div>

                            {activePopup === "file" ? (
                                <div className="simple-editor-modal-body">
                                    <div className="file-operations-grid">
                                        <button
                                            className="simple-editor-leave text-xs py-2 px-3"
                                            onClick={saveLocal}
                                            disabled={!editor}
                                            title="Download file to your device"
                                        >
                                            Save Local
                                        </button>
                                        <button
                                            className="simple-editor-leave text-xs py-2 px-3"
                                            onClick={saveGroup}
                                            disabled={!editor || !isGroupSession || fileBusy}
                                            title={!isGroupSession ? "Only available in group sessions" : "Save to group storage"}
                                        >
                                            {fileBusy ? "Saving..." : "Save Group"}
                                        </button>
                                        <button
                                            className="simple-editor-leave text-xs py-2 px-3"
                                            onClick={openLocalFile}
                                            disabled={!editor}
                                            title="Upload file from your device"
                                        >
                                            Open Local
                                        </button>
                                        <button
                                            className="simple-editor-leave text-xs py-2 px-3"
                                            onClick={() => {
                                                const next = !showGroupFiles
                                                setShowGroupFiles(next)
                                                if (next) void loadGroupFiles()
                                            }}
                                            disabled={!editor || !isGroupSession}
                                            title={!isGroupSession ? "Only available in group sessions" : "Browse group files"}
                                        >
                                            {showGroupFiles ? "Hide Group" : "Open Group"}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="simple-editor-modal-body">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                                        <input
                                            type="text"
                                            value={fileMeta.courseId}
                                            onChange={(e) =>
                                                setFileMeta((prev) => ({ ...prev, courseId: e.target.value }))
                                            }
                                            placeholder="Course ID"
                                            className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-3 py-2 text-sm"
                                            aria-label="Course ID"
                                        />
                                        <input
                                            type="text"
                                            value={fileMeta.projectId}
                                            onChange={(e) =>
                                                setFileMeta((prev) => ({ ...prev, projectId: e.target.value }))
                                            }
                                            placeholder="Project ID"
                                            className="rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-3 py-2 text-sm"
                                            aria-label="Project ID"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <div className="flex flex-col sm:flex-row gap-2">
                                            <input
                                                type="text"
                                                value={fileMeta.currentTag}
                                                onChange={(e) =>
                                                    setFileMeta((prev) => ({ ...prev, currentTag: e.target.value }))
                                                }
                                                placeholder="Add a tag"
                                                className="flex-1 rounded-lg border border-(--color-border) bg-(--color-bg-button) text-(--color-text) px-3 py-2 text-sm"
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        e.preventDefault()
                                                        handleAddTag()
                                                    }
                                                }}
                                                aria-label="New tag"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleAddTag}
                                                disabled={!fileMeta.currentTag.trim()}
                                                className="flex items-center justify-center rounded-lg h-9 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-semibold hover:bg-(--color-bg-button-hover) disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                            >
                                                Add tag
                                            </button>
                                        </div>
                                        {fileMeta.tags.length > 0 && (
                                            <div className="flex flex-wrap gap-2">
                                                {fileMeta.tags.map((tag) => (
                                                    <button
                                                        key={tag}
                                                        type="button"
                                                        onClick={() => handleRemoveTag(tag)}
                                                        className="flex items-center gap-2 rounded-full bg-(--color-bg-button) px-3 py-1 text-xs text-(--color-text) hover:bg-(--color-bg-button-hover) transition-colors"
                                                        aria-label={`Remove tag: ${tag}`}
                                                    >
                                                        <span>{tag}</span>
                                                        <span className="text-(--color-text-muted)">×</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                <EditorContext.Provider value={{ editor: editorReady ? editor : null }}>
                    <Toolbar ref={toolbarRef} className="simple-editor-toolbar">
                        {editorReady && mobileView === "main" ? (
                            <MainToolbarContent
                                onHighlighterClick={() => setMobileView("highlighter")}
                                onLinkClick={() => setMobileView("link")}
                                isMobile={isMobile}
                                peers={peers}
                                onLeave={onLeave}
                                providerRef={providerRef}
                                editor={editor}
                            />
                        ) : editorReady ? (
                            <MobileToolbarContent
                                type={mobileView === "highlighter" ? "highlighter" : "link"}
                                onBack={() => setMobileView("main")}
                            />
                        ) : null
                        }
                    </Toolbar>

                    {editorReady && (
                        <div 
                            className="simple-editor-content"
                            onClick={() => {
                                if (!editor || editor.isDestroyed) return;
                                const hasView = !!editor.view;
                                if (!hasView) return;
                                if (!editor.view.hasFocus()) {
                                    editor.commands.focus();
                                }
                            }}
                        >
                            <EditorContent editor={editor} className="simple-editor-prose" />
                        </div>
                    )}
                </EditorContext.Provider>
            </div>
        </div>
    );
}
