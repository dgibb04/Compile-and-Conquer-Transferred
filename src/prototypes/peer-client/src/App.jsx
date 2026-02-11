import { useEffect } from "react";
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

import { NavigationProvider, useNavigation } from "./context/NavigationContext";
import CollaborativeEditor from "./components/pages/CollaborativeEditor";

const PageRouter = () => {
    const { currentPage, isLoggedIn, userRole, navigateTo, isAuthChecking } = useNavigation();

    const pages = {
        home: {
            path: "",
            auth: "public",
            component: <MainPage />,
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
        help: {
            path: "help",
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

    return (
        <>
            <Header />
            <PageRouter />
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
