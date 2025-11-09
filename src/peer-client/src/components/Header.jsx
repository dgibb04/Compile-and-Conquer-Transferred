import { useEffect, useState } from "react";
import { useNavigation } from "../context/NavigationContext";

export default function Header() {
    const [isDark, setIsDark] = useState(
        document.documentElement.classList.contains("new-dark")
    );

    // From context
    const { navigateTo, currentPage, isLoggedIn } = useNavigation();

    useEffect(() => {
        // Apply saved theme on mount
        const savedTheme = localStorage.theme;
        const isDarkMode = savedTheme === "new-dark";
        document.documentElement.classList.toggle("new-dark", isDarkMode);
        setIsDark(isDarkMode);
    }, []);

    const toggleDark = () => {
        const nowDark = !isDark;
        setIsDark(nowDark);
        document.documentElement.classList.toggle("new-dark", nowDark);
        localStorage.theme = nowDark ? "new-dark" : "light";
    };

    const LightIcon = () => {
        return (
            <svg xmlns="http://www.w3.org/2000/svg" height="18px" viewBox="0 -960 960 960" width="24px" fill="currentColor">
                <path d="M480-760q-17 0-28.5-11.5T440-800v-80q0-17 11.5-28.5T480-920q17 0 28.5 11.5T520-880v80q0 17-11.5 28.5T480-760Zm198 82q-11-11-11-27.5t11-28.5l56-57q12-12 28.5-12t28.5 12q11 11 11 28t-11 28l-57 57q-11 11-28 11t-28-11Zm122 238q-17 0-28.5-11.5T760-480q0-17 11.5-28.5T800-520h80q17 0 28.5 11.5T920-480q0 17-11.5 28.5T880-440h-80ZM480-40q-17 0-28.5-11.5T440-80v-80q0-17 11.5-28.5T480-200q17 0 28.5 11.5T520-160v80q0 17-11.5 28.5T480-40ZM226-678l-57-56q-12-12-12-29t12-28q11-11 28-11t28 11l57 57q11 11 11 28t-11 28q-12 11-28 11t-28-11Zm508 509-56-57q-11-12-11-28.5t11-27.5q11-11 27.5-11t28.5 11l57 56q12 11 11.5 28T791-169q-12 12-29 12t-28-12ZM80-440q-17 0-28.5-11.5T40-480q0-17 11.5-28.5T80-520h80q17 0 28.5 11.5T200-480q0 17-11.5 28.5T160-440H80Zm89 271q-11-11-11-28t11-28l57-57q11-11 27.5-11t28.5 11q12 12 12 28.5T282-225l-56 56q-12 12-29 12t-28-12Zm311-71q-100 0-170-70t-70-170q0-100 70-170t170-70q100 0 170 70t70 170q0 100-70 170t-170 70Zm0-80q66 0 113-47t47-113q0-66-47-113t-113-47q-66 0-113 47t-47 113q0 66 47 113t113 47Zm0-160Z" />
            </svg>
        );
    };

    const DarkIcon = () => {
        return (
            <svg xmlns="http://www.w3.org/2000/svg" height="18px" viewBox="0 -960 960 960" width="24px" fill="currentColor">
                <path d="M484-80q-84 0-157.5-32t-128-86.5Q144-253 112-326.5T80-484q0-128 72-232t193-146q22-8 41 5.5t18 36.5q-3 85 27 162t90 137q60 60 137 90t162 27q26-1 38.5 17.5T863-345q-44 120-147.5 192.5T484-80Zm0-80q88 0 163-44t118-121q-86-8-163-43.5T464-465q-61-61-97-138t-43-163q-77 43-120.5 118.5T160-484q0 135 94.5 229.5T484-160Zm-20-305Z" />
            </svg>
        );
    };

    return (
        <header className="flex items-center justify-between whitespace-nowrap border-b border-solid border-(--color-border-muted) px-10 py-3">
            <button
                onClick={() => navigateTo("home")}
                className="flex items-center gap-4 text-(--color-text) hover:opacity-80 transition-opacity"
            >
                <div className="size-4">
                    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M24 4H42V17.3333V30.6667H24V44H6V30.6667V17.3333H24V4Z"
                            fill="currentColor"
                        />
                    </svg>
                </div>
                <h2 className="text-(--color-text) text-lg font-bold leading-tight tracking-[-0.015em]">
                    StudyShare
                </h2>
            </button>

            <div className="flex flex-1 justify-end gap-8">
                {isLoggedIn ? (
                    <div className="flex items-center gap-9">
                        <button
                            onClick={() => navigateTo("myfiles")}
                            className={`text-(--color-text) text-sm font-medium hover:opacity-80 transition-opacity ${
                                currentPage === "myfiles" ? "font-bold" : ""
                            }`}
                        >
                            My Files
                        </button>
                        <button
                            onClick={() => navigateTo("sharedfiles")}
                            className={`text-(--color-text) text-sm font-medium hover:opacity-80 transition-opacity ${
                                currentPage === "sharedfiles" ? "font-bold" : ""
                            }`}
                        >
                            Shared Files
                        </button>
                    </div>
                ) : (
                    <div className="flex items-center gap-9">
                        <button
                            onClick={() => navigateTo("features")}
                            className={`text-(--color-text) text-sm font-medium hover:opacity-80 transition-opacity ${
                                currentPage === "features" ? "font-bold" : ""
                            }`}
                        >
                            Features
                        </button>
                        <button
                            onClick={() => navigateTo("help")}
                            className={`text-(--color-text) text-sm font-medium hover:opacity-80 transition-opacity ${
                                currentPage === "help" ? "font-bold" : ""
                            }`}
                        >
                            Support
                        </button>
                    </div>
                )}

                <div className="flex items-center gap-2">
                    
                    <button
                        onClick={toggleDark}
                        className="p-2 h-10 rounded-md hover:bg-(--color-bg-button) transition-colors"
                        aria-label="Toggle dark mode"
                    >
                        {isDark ? <LightIcon /> : <DarkIcon />}
                    </button>

                    {!isLoggedIn && (
                        <div className="flex gap-2">
                            <button className="flex min-w-[84px] items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold">
                                <span className="truncate">Download</span>
                            </button>
                            <button
                                className="flex min-w-[84px] items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-bold"
                                onClick={() => navigateTo("login")}
                            >
                                <span className="truncate">Login</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
