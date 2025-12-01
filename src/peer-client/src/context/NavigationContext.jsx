import { createContext, useContext, useState, useEffect } from "react";

const NavigationContext = createContext();

export const NavigationProvider = ({ children }) => {
    const [currentPage, setCurrentPage] = useState("home");
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [userRole, setUserRole] = useState("public");
    const [currentUser, setCurrentUser] = useState(null);
    const [editorSession, setEditorSession] = useState(null);
    const [editorPeers, setEditorPeers] = useState([]);

    const navigateTo = (page) => {
        if (page === currentPage) return;
        setCurrentPage(page);
        window.history.pushState({ page }, "", `/${page === "home" ? "" : page}`);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    useEffect(() => {
        const handlePopState = (event) => {
            const page = event.state?.page || "home";
            setCurrentPage(page);
        };
        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, []);

    useEffect(() => {
        const path = window.location.pathname.slice(1);
        setCurrentPage(path || "home");
    }, []);

    return (
        <NavigationContext.Provider
            value={{
                navigateTo,
                currentPage,
                isLoggedIn,
                setIsLoggedIn,
                userRole,
                setUserRole,
                currentUser,
                setCurrentUser,
                editorSession,
                setEditorSession,
                editorPeers,
                setEditorPeers,
            }}
        >
            {children}
        </NavigationContext.Provider>
    );
};

export const useNavigation = () => useContext(NavigationContext);
