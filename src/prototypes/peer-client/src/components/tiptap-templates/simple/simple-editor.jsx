import { WebrtcProvider } from "y-webrtc"
import Collaboration from '@tiptap/extension-collaboration'
import { getYDoc } from "../../../lib/ydoc"
import CollaborationCaret from '@tiptap/extension-collaboration-caret'

import { useEffect, useRef, useState } from "react"
import { EditorContent, EditorContext } from "@tiptap/react"
import { Editor } from '@tiptap/core'
import { useNavigation } from "../../../context/NavigationContext"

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

const MainToolbarContent = ({
    onHighlighterClick,
    onLinkClick,
    isMobile,
    peers,
    onLeave,
    providerRef,
}) => {
    return (
        <>
            <Button
                onClick={() => {
                    providerRef.current?.destroy()
                    onLeave()
                }}
            >
                Back
            </Button>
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

export function SimpleEditor({ roomName, userName, userColor, onLeave, title }) {
    const isMobile = useIsBreakpoint()
    const [mobileView, setMobileView] = useState("main")
    const toolbarRef = useRef(null)

    const [editor, setEditor] = useState(null)
    const [peers, setPeers] = useState([])
    const { setEditorPeers } = useNavigation()

    const ydocRef = useRef(null)
    const providerRef = useRef(null)

    useEffect(() => {
        if (editor || providerRef.current) return;

        const ydoc = getYDoc(roomName)
        ydocRef.current = ydoc

        const provider = new WebrtcProvider(roomName, ydoc, {
            signaling: [signalingUrl],
            peerOpts: {
                config: {
                    iceServers: [
                        {
                            urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']
                        },
                        {
                            urls: 'turn:study-share.app:3478',
                            username: 'admin',
                            credential: 'password123'
                        }
                    ]
                }
            }
        })
        providerRef.current = provider;

        provider.awareness.setLocalStateField("user", {
            name: userName,
            color: userColor,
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
                        color: userColor,
                    },
                }),
            ],
        })

        setEditor(instance);

        return () => {
            provider.awareness.off("change", updatePeers)
            provider.destroy();
            instance.destroy();
            setEditorPeers([]);
            providerRef.current = null;
        };
    }, [roomName, setEditorPeers, userName, userColor]);

    useEffect(() => {
        if (!isMobile && mobileView !== "main") {
            setMobileView("main")
        }
    }, [isMobile, mobileView])

    const headerTitle = title || `Editor • ${roomName}`

    return (
        <div className="simple-editor-wrapper">
            <div className="simple-editor-shell">
                <div className="simple-editor-header">
                    <div>
                        <p className="simple-editor-kicker">Collaborative Editor</p>
                        <h2 className="simple-editor-title">{headerTitle}</h2>
                        <p className="simple-editor-subtitle">Room: {roomName}</p>
                    </div>
                    <button className="simple-editor-leave" onClick={onLeave}>
                        Leave
                    </button>
                </div>

                <EditorContext.Provider value={{ editor }}>
                    <Toolbar ref={toolbarRef} className="simple-editor-toolbar shadow bg-white">
                        {mobileView === "main" ? (
                            <MainToolbarContent
                                onHighlighterClick={() => setMobileView("highlighter")}
                                onLinkClick={() => setMobileView("link")}
                                isMobile={isMobile}
                                peers={peers}
                                onLeave={onLeave}
                                providerRef={providerRef}
                            />
                        ) : (
                            <MobileToolbarContent
                                type={mobileView === "highlighter" ? "highlighter" : "link"}
                                onBack={() => setMobileView("main")}
                            />
                        )}
                    </Toolbar>

                    {editor && (
                        <div className="simple-editor-content">
                            <EditorContent editor={editor} className="simple-editor-prose" />
                        </div>
                    )}
                </EditorContext.Provider>
            </div>
        </div>
    );
}
