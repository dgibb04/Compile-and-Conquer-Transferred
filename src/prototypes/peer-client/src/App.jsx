import { useEffect, useRef } from "react";
import Header from "./components/Header";
import MainPage from "./components/pages/MainPage";
import LoginPage from "./components/pages/LoginPage";
import SupportPage from "./components/pages/SupportPage";
import MyFilesPage from "./components/pages/MyFilesPage";
import SharedFilesPage from "./components/pages/SharedFilesPage";
import RegisterPage from "./components/pages/RegisterPage";
import DownloadPage from "./components/pages/DownloadPage";
import UploadPage from "./components/pages/UploadPageEnhanced";
import GroupsPage from "./components/pages/GroupsPage";
import GroupInviteAccept from "./components/pages/GroupInviteAccept";
import { useBackendAuth } from "./api/useBackendAuth";
import { startPeerPresence } from "./api/peerFileService";
import { startPeerTransferBridge, stopPeerTransferBridge } from "./api/peerTransferBridge";

import { NavigationProvider, useNavigation } from "./context/NavigationContext";
import CollaborativeEditor from "./components/pages/CollaborativeEditor";

import LandingPage from "./components/pages/LandingPage";

const PageRouter = () => {
    const { currentPage, isLoggedIn, userRole, navigateTo, isAuthChecking } = useNavigation();

    const pages = {
        home: {
            path: "",
            auth: "public",
            component: <LandingPage />,
        },
        login: {
            path: "login",
            auth: "public",
            component: <LoginPage />,
        },
        register: {
            path: "register",
            auth: "public",
            component: <RegisterPage />,
        },
        support: {
            path: "support",
            auth: "public",
            component: <SupportPage />,
        },
        download: {
            path: "download",
            auth: "public",
            component: <DownloadPage />,
        },
        shared: {
            path: "shared",
            auth: "user",
            component: <SharedFilesPage />,
        },
        myfiles: {
            path: "myfiles",
            auth: "user",
            component: <MyFilesPage />,
        },
        sharedfiles: {
            path: "sharedfiles",
            auth: "user",
            component: <SharedFilesPage />,
        },
        editor: {
            path: "editor",
            auth: "public",
            component: <CollaborativeEditor />,
        },
        upload: {
            path: "upload",
            auth: "user",
            component: <UploadPage />,
        },
        groups: {
            path: "groups",
            auth: "user",
            component: <GroupsPage />,
        },
        "groups/invite": {
            path: "groups/invite",
            auth: "public",
            component: <GroupInviteAccept />,
        },

    };

    const canAccess = (auth) => {
        if (auth === "public") return true;
        if (auth === "user" && isLoggedIn) return true;
        if (auth === "admin" && userRole === "admin") return true;
        return false;
    };

    const page = pages[currentPage] || pages.home;
    const hasAccess = canAccess(page.auth);

    useEffect(() => {
        if (!isAuthChecking && !hasAccess && currentPage !== "login") {
            navigateTo("login");
        }
    }, [isAuthChecking, hasAccess, currentPage, navigateTo]);

    if (isAuthChecking) {
        return null;
    }

    return hasAccess ? page.component : <LoginPage />;
};
function AppInner() {
    useBackendAuth();
    const { isLoggedIn, setCurrentPeerId } = useNavigation();
    const presenceRef = useRef(null);

    useEffect(() => {
        if (!presenceRef.current) {
            presenceRef.current = startPeerPresence();
        }

        const peerIdKey = "cc_peer_id";
        const existingPeerId = window.sessionStorage.getItem(peerIdKey);
        const generatedPeerId = typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `peer-${Date.now()}`;
        const peerId = existingPeerId || generatedPeerId;

        if (!existingPeerId) {
            window.sessionStorage.setItem(peerIdKey, peerId);
        }
        setCurrentPeerId(peerId);

        if (isLoggedIn) {
            presenceRef.current.start(peerId).catch((err) => {
                console.warn("Peer presence start failed:", err?.message || err);
            });
            try {
                startPeerTransferBridge(peerId);
            } catch (err) {
                console.warn("Peer transfer bridge start failed:", err?.message || err);
            }
        } else {
            presenceRef.current.stop().catch(() => {});
            stopPeerTransferBridge();
        }

        const handleBeforeUnload = () => {
            stopPeerTransferBridge();
            presenceRef.current?.stop?.().catch(() => {});
        };
        window.addEventListener("beforeunload", handleBeforeUnload);

        return () => {
            stopPeerTransferBridge();
            window.removeEventListener("beforeunload", handleBeforeUnload);
        };
    }, [isLoggedIn, setCurrentPeerId]);

    return (
        <>
            <Header />
            <main className="pt-20">
                <PageRouter />
            </main>
        </>
    );
}

export default function App() {
    return (
        <NavigationProvider>
            <AppInner />
        </NavigationProvider>
    );
}
