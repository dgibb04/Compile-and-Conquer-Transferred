import Header from "./components/Header";
import MainPage from "./components/MainPage";
import LoginPage from "./components/LoginPage";
import SupportPage from "./components/SupportPage";
import MyFilesPage from "./components/MyFilesPage";
import SharedFilesPage from "./components/SharedFilesPage";
import RegisterPage from "./components/RegisterPage";
import DownloadPage from "./components/DownloadPage";
import EditorPage from "./components/EditorPage";

import { NavigationProvider, useNavigation } from "./context/NavigationContext";
import CollaborativeEditor from "./components/CollaborativeEditor";

const PageRouter = () => {
    const { currentPage, isLoggedIn, userRole } = useNavigation();

    const pages = {
        home: {
            path: "",
            auth: "public",
            component: <CollaborativeEditor />,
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
        files: {
            path: "files",
            auth: "user",
            component: <MyFilesPage />,
        },
        shared: {
            path: "shared",
            auth: "user",
            component: <SharedFilesPage />,
        },
        editor: {
            path: "editor",
            auth: "user",
            component: <EditorPage />,
        },
    };

    const canAccess = (auth) => {
        if (auth === "public") return true;
        if (auth === "user" && isLoggedIn) return true;
        if (auth === "admin" && userRole === "admin") return true;
        return false;
    };

    const page = pages[currentPage] || pages.home;
    return canAccess(page.auth) ? page.component : <LoginPage />;
};

export default function App() {
    return (
        <NavigationProvider>
            <Header />
            <PageRouter />
        </NavigationProvider>
    );
}