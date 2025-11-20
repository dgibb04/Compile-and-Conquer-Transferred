import { useEffect } from "react";
import { api } from "./client";
import { useNavigation } from "../context/NavigationContext";

export function useBackendAuth() {
    const { setIsLoggedIn, setUserRole } = useNavigation();

    useEffect(() => {
        async function checkSession() {
            try {
                const res = await api("/api/auth/me");
                setIsLoggedIn(true);
                setUserRole(res.user?.role || "user");
            } catch (e) {
                setIsLoggedIn(false);
                setUserRole(null);
            }
        }
        checkSession();
    }, []);
}
