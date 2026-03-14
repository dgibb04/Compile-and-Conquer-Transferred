import { useEffect } from "react";
import { api } from "./client";
import { useNavigation } from "../context/NavigationContext";

export function useBackendAuth() {
    const { setIsLoggedIn, setUserRole, setCurrentUser, setIsAuthChecking } = useNavigation();

    useEffect(() => {
        async function checkSession() {
            try {
                const res = await api("/api/auth/me");
                setIsLoggedIn(true);
                setUserRole(res.user?.role || "user");
                setCurrentUser(res.user || null);
            } catch (e) {
                setIsLoggedIn(false);
                setUserRole(null);
                setCurrentUser(null);
            } finally {
                setIsAuthChecking(false);
            }
        }
        checkSession();
    }, []);
}
