import { createContext, useContext, useState, useEffect } from "react";

const NavigationContext = createContext();

export const NavigationProvider = ({ children }) => {
    const [currentPage, setCurrentPage] = useState("home");

    const [currentParams, setCurrentParams] = useState(new URLSearchParams()); 
    
    
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [isAuthChecking, setIsAuthChecking] = useState(true);
    const [userRole, setUserRole] = useState("public");
    const [currentUser, setCurrentUser] = useState(null);
    const [editorSession, setEditorSession] = useState(null);
    const [editorPeers, setEditorPeers] = useState([]);
    const [currentPeerId, setCurrentPeerId] = useState(null);
    const [activeSessions, setActiveSessions] = useState([]);
    const [onlinePeers, setOnlinePeers] = useState([]);
    const [roomParticipants, setRoomParticipants] = useState({});

    const navigateTo = (url) => {
        // Split the input (e.g., "editor?fileId=123")
        const [pathPart, queryPart] = url.split("?");
        
        // Normalize path (remove leading slash if user typed "/editor")
        const pageKey = pathPart.startsWith("/") ? pathPart.slice(1) : pathPart;
        
        // Update State
        setCurrentPage(pageKey || "home");
        setCurrentParams(new URLSearchParams(queryPart || ""));

        // Push to browser history (Full URL)
        const browserPath = pageKey === "home" ? "/" : `/${url}`;
        window.history.pushState({ page: pageKey }, "", browserPath);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    // Update Initial Load Logic
    useEffect(() => {
        const path = window.location.pathname.slice(1);
        setCurrentPage(path || "home");
        // Capture initial params on refresh
        setCurrentParams(new URLSearchParams(window.location.search));
    }, []);

    // Handle Browser "Back" Button
    useEffect(() => {
        const handlePopState = (event) => {
            const page = event.state?.page || window.location.pathname.slice(1) || "home";
            setCurrentPage(page);
            setCurrentParams(new URLSearchParams(window.location.search));
        };
        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, []);

    return (
        <NavigationContext.Provider
            value={{
                navigateTo,
                currentPage,
                currentParams,
                isLoggedIn,
                setIsLoggedIn,
                isAuthChecking,
                setIsAuthChecking,
                userRole,
                setUserRole,
                currentUser,
                setCurrentUser,
                editorSession,
                setEditorSession,
                editorPeers,
                setEditorPeers,
                currentPeerId,
                setCurrentPeerId,
                activeSessions,
                setActiveSessions,
                onlinePeers,
                setOnlinePeers,
                roomParticipants,
                setRoomParticipants,
            }}
        >
            {children}
        </NavigationContext.Provider>
    );
};

export const useNavigation = () => useContext(NavigationContext);