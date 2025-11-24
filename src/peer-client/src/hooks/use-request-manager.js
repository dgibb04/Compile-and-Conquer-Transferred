import { useState, useRef, useEffect } from "react";

export function useRequestManager() {
    const [isLocked, setIsLocked] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const cooldownIntervalRef = useRef(null);

    // Lock all UI actions
    const lock = () => setIsLocked(true);
    const unlock = () => setIsLocked(false);

    const applyCooldown = (seconds) => {
        setCooldown(seconds);

        if (cooldownIntervalRef.current) {
            clearInterval(cooldownIntervalRef.current);
        }

        cooldownIntervalRef.current = setInterval(() => {
            setCooldown(prev => {
                if (prev <= 1) {
                    clearInterval(cooldownIntervalRef.current);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    //disable global clicks during locked state
    useEffect(() => {
        document.body.style.pointerEvents = isLocked ? "none" : "auto";
        return () => {
            document.body.style.pointerEvents = "auto";
        };
    }, [isLocked]);

    return {
        isLocked,
        cooldown,
        lock,
        unlock,
        applyCooldown
    };
}
