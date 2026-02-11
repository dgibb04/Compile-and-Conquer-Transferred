import { useEffect, useState, useRef } from "react";
import { useNavigation } from "../context/NavigationContext";
import { GROUP_ROUTES } from "../constants/routes";

function UserDropdown({ user, onLogout, showName = true, isMobile = false }) {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef(null);
    const toggleRef = useRef(null);

    const displayName = user?.full_name || user?.name || user?.email || "User";
    const userInitial = displayName?.charAt(0)?.toUpperCase() || "?";

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!isOpen) return;
            // If clicked toggle button, ignore (it handles its own click)
            if (toggleRef.current?.contains(event.target)) {
                return;
            }
            // If clicked inside menu, ignore (unless we want to close on selection, handled by handlers)
            if (menuRef.current?.contains(event.target)) {
                return;
            }
            setIsOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen]);

    return (
        <div className={isMobile ? "static" : "relative"}>
            <button
                ref={toggleRef}
                onClick={() => setIsOpen(!isOpen)}
                onMouseDown={(e) => e.preventDefault()}
                className="flex items-center gap-2 p-1 pr-2 rounded-lg hover:bg-(--color-bg-button-hover) transition-colors border border-transparent hover:border-(--color-border-muted)"
            >
                <div className="w-8 h-8 rounded-full bg-(--color-bg-button) text-(--color-text) font-semibold flex items-center justify-center uppercase border border-(--color-border-muted)">
                    {userInitial}
                </div>
                {showName && (
                   <p className="text-(--color-text) text-sm font-semibold max-w-[150px] truncate">{displayName}</p>
                )}
                <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    height="18" 
                    viewBox="0 -960 960 960" 
                    width="18" 
                    fill="currentColor"
                    className={`text-(--color-text-muted) transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                >
                    <path d="M480-360 280-560h400L480-360Z"/>
                </svg>
            </button>
            
            {isOpen && (
                <div 
                    ref={menuRef} 
                    className={
                        isMobile 
                        ? "absolute left-0 top-full w-full bg-(--color-bg) border-t border-b border-(--color-border-muted) shadow-lg z-50 flex flex-col py-2"
                        : "absolute right-0 top-full mt-2 w-56 bg-(--color-bg) border border-(--color-border-muted) rounded-lg shadow-xl py-1 z-50"
                    }
                >
                    <div className={`${isMobile ? "px-5" : "px-4"} py-3 ${isMobile ? "" : "border-b border-(--color-border-muted)"}`}>
                        <p className="text-xs text-(--color-text-muted)">Signed in as</p>
                        <p className="text-sm font-bold text-(--color-text) truncate">{displayName}</p>
                    </div>
                    <button
                         onClick={() => {
                             onLogout();
                             setIsOpen(false);
                         }}
                         className={`w-full text-left font-medium text-(--color-text) hover:bg-(--color-bg-button-hover) flex items-center gap-2 transition-colors ${
                             isMobile 
                             ? "px-5 py-3 text-base border-t border-(--color-border-muted)" 
                             : "px-4 py-2 text-sm"
                         }`}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" height="20px" viewBox="0 -960 960 960" width="20px" fill="currentColor">
                           <path d="M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h280v80H200v560h280v80H200Zm440-160-55-58 102-102H360v-80h327L585-622l55-58 200 200-200 200Z"/>
                        </svg>
                        Sign out
                    </button>
                </div>
            )}
        </div>
    );
}

export default function Header() {
    const getInitialTheme = () => {
        if (typeof window === "undefined") return false;
        const savedTheme = localStorage.getItem("theme");
        const isDarkMode = savedTheme === "new-dark";
        document.documentElement.classList.toggle("new-dark", isDarkMode);
        document.documentElement.classList.toggle("dark", isDarkMode);
        return isDarkMode;
    };

    const [isDark, setIsDark] = useState(getInitialTheme);
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);
    const { navigateTo, currentPage, isLoggedIn, setIsLoggedIn, currentUser, setCurrentUser } = useNavigation();
    const toggleRef = useRef(null);

    // For mobile / small devices: if menu is open and click is outside menu, close it
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!menuOpen) return;

            // If clicked menu or toggle button → ignore
            if (
                menuRef.current?.contains(event.target) ||
                toggleRef.current?.contains(event.target)
            ) {
                return;
            }
            // Otherwise close
            setMenuOpen(false);
        };
        // Listen for all clicks on the document
        document.addEventListener("mousedown", handleClickOutside);

        // Cleanup when component unmounts or menu state changes
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [menuOpen]);

    // Close dropdown on resize
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 768) setMenuOpen(false);
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const toggleDark = () => {
        const nowDark = !isDark;
        setIsDark(nowDark);
        document.documentElement.classList.toggle("new-dark", nowDark);
        document.documentElement.classList.toggle("dark", nowDark);
        localStorage.theme = nowDark ? "new-dark" : "light";
    };

    const handleNavClick = (page) => {
        navigateTo(page);
        setMenuOpen(false);
    };

    const handleLogout = () => {
        navigateTo("home");
        setIsLoggedIn(false);
        setCurrentUser(null);
    }

    const LightIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" height="18px" viewBox="0 -960 960 960" width="24px" fill="currentColor">
            <path d="M480-760q-17 0-28.5-11.5T440-800v-80q0-17 11.5-28.5T480-920q17 0 28.5 11.5T520-880v80q0 17-11.5 28.5T480-760Zm198 82q-11-11-11-27.5t11-28.5l56-57q12-12 28.5-12t28.5 12q11 11 11 28t-11 28l-57 57q-11 11-28 11t-28-11Zm122 238q-17 0-28.5-11.5T760-480q0-17 11.5-28.5T800-520h80q17 0 28.5 11.5T920-480q0 17-11.5 28.5T880-440h-80ZM480-40q-17 0-28.5-11.5T440-80v-80q0-17 11.5-28.5T480-200q17 0 28.5 11.5T520-160v80q0 17-11.5 28.5T480-40ZM226-678l-57-56q-12-12-12-29t12-28q11-11 28-11t28 11l57 57q11 11 11 28t-11 28q-12 11-28 11t-28-11Zm508 509-56-57q-11-12-11-28.5t11-27.5q11-11 27.5-11t28.5 11l57 56q12 11 11.5 28T791-169q-12 12-29 12t-28-12ZM80-440q-17 0-28.5-11.5T40-480q0-17 11.5-28.5T80-520h80q17 0 28.5 11.5T200-480q0 17-11.5 28.5T160-440H80Zm89 271q-11-11-11-28t11-28l57-57q11-11 27.5-11t28.5 11q12 12 12 28.5T282-225l-56 56q-12 12-29 12t-28-12Zm311-71q-100 0-170-70t-70-170q0-100 70-170t170-70q100 0 170 70t70 170q0 100-70 170t-170 70Zm0-80q66 0 113-47t47-113q0-66-47-113t-113-47q-66 0-113 47t-47 113q0 66 47 113t113 47Zm0-160Z" />
        </svg>
    );

    const DarkIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" height="18px" viewBox="0 -960 960 960" width="24px" fill="currentColor">
            <path d="M484-80q-84 0-157.5-32t-128-86.5Q144-253 112-326.5T80-484q0-128 72-232t193-146q22-8 41 5.5t18 36.5q-3 85 27 162t90 137q60 60 137 90t162 27q26-1 38.5 17.5T863-345q-44 120-147.5 192.5T484-80Zm0-80q88 0 163-44t118-121q-86-8-163-43.5T464-465q-61-61-97-138t-43-163q-77 43-120.5 118.5T160-484q0 135 94.5 229.5T484-160Zm-20-305Z" />
        </svg>
    );

    const NavLinks = ({ isMobile = false }) => (
        <div className={`flex ${isMobile ? "flex-col" : "flex-row items-center gap-3"} text-(--color-text)`}>
            {isLoggedIn ? (
                <>
                    <button
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleNavClick("myfiles")}
                        className={`text-sm font-medium p-2 h-10 rounded-md hover:bg-(--color-bg-button-hover) transition-colors ${currentPage === "myfiles" ? "font-bold" : ""} ${isMobile ? "px-3 py-2" : ""}`}
                    >
                        My Files
                    </button>
                    <button
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleNavClick("sharedfiles")}
                        className={`text-sm font-medium p-2 h-10 rounded-md hover:bg-(--color-bg-button-hover) transition-colors ${currentPage === "sharedfiles" ? "font-bold" : ""} ${isMobile ? "px-3 py-2" : ""}`}
                    >
                        Shared Files
                    </button>
                    <button
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleNavClick(GROUP_ROUTES.list)}
                        className={`text-sm font-medium p-2 h-10 rounded-md hover:bg-(--color-bg-button-hover) transition-colors ${currentPage === GROUP_ROUTES.list ? "font-bold" : ""} ${isMobile ? "px-3 py-2" : ""}`}
                    >
                        Groups
                    </button>
                    <button
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleNavClick("help")}
                        className={`text-sm font-medium p-2 h-10 rounded-md hover:bg-(--color-bg-button-hover) transition-colors ${currentPage === "help" ? "font-bold" : ""} ${isMobile ? "px-3 py-2" : ""}`}
                    >
                        Support
                    </button>
                    <button
                        className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-bold hover:bg-(--color-bg-button-hover) transition-colors"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => navigateTo("upload")}
                     >
                        Upload
                    </button>
                </>
            ) : (
                <>
                    {/*
                    <button
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleNavClick("editor")}
                        className={`text-sm font-medium p-2 h-10 rounded-md hover:bg-(--color-bg-button-hover) transition-colors ${currentPage === "features" ? "font-bold" : ""} ${isMobile ? "px-3 py-2" : ""}`}
                    >
                        Public Editor
                    </button>
                    <button
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleNavClick("groups")}
                        className={`text-sm font-medium p-2 h-10 rounded-md hover:bg-(--color-bg-button-hover) transition-colors ${currentPage === "groups" ? "font-bold" : ""} ${isMobile ? "px-3 py-2" : ""}`}
                    >
                        Groups
                    </button>*/}
                    <button
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleNavClick("register")}
                        className={`text-sm font-medium p-2 h-10 rounded-md hover:bg-(--color-bg-button-hover) transition-colors ${currentPage === "groups" ? "font-bold" : ""} ${isMobile ? "px-3 py-2" : ""}`}
                    >
                        Register
                    </button>
                    <button
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleNavClick("help")}
                        className={`text-sm font-medium p-2 h-10 rounded-md hover:bg-(--color-bg-button-hover) transition-colors ${currentPage === "help" ? "font-bold" : ""} ${isMobile ? "px-3 py-2" : ""}`}
                    >
                        Support
                    </button>
                </>
            )}
        </div>
    );

    return (
        <header className="sticky top-0 z-50 bg-(--color-bg) border-b border-(--color-border-muted) px-4 md:px-10 py-3 flex items-center justify-between">
            {/* Logo */}
            <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => navigateTo("home")}
                className="
                    flex items-center gap-4
                    transition-transform duration-300
                    hover:scale-105 
                    hover:text-(--color-accent)
                    group
                    pl-2 md:pl-0
                "
            >
                <div className="size-4 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110">
                    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="transition-colors duration-300 group-hover:fill-(--color-accent)">
                        <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M24 4H42V17.3333V30.6667H24V44H6V30.6667V17.3333H24V4Z"
                            fill="currentColor"
                        />
                    </svg>
                </div>
                <h2 className="text-(--color-text) text-lg font-bold leading-tight tracking-[-0.015em] transition-colors duration-300 group-hover:text-(--color-accent)">
                    StudyShare
                </h2>
            </button>


            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-4">
                {/* Dark toggle always leftmost */}
                <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={toggleDark}
                    className="p-2 h-10 rounded-md hover:bg-(--color-bg-button-hover) transition-colors"
                    aria-label="Toggle dark mode"
                >
                    {isDark ? <LightIcon /> : <DarkIcon />}
                </button>

                <NavLinks />

                <div className="flex items-center gap-2">
                    {isLoggedIn && (
                        <UserDropdown user={currentUser} onLogout={handleLogout} showName={true} />
                    )}

                    {/* Public user buttons */}
                    {!isLoggedIn && (
                        <div className="flex gap-2">
                            <button
                                onClick={() => navigateTo("download")}
                                onMouseDown={(e) => e.preventDefault()}
                                className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
                            >
                                Download
                            </button>
                            <button
                                className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-bold hover:bg-(--color-bg-button-hover) transition-colors"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => navigateTo("login")}
                            >
                                Login
                            </button>
                        </div>
                    )}
                </div>

            </div>

            {/* Mobile controls */}
            <div className="md:hidden flex items-center gap-2">
                {/* Dark toggle always leftmost */}
                <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={toggleDark}
                    className="p-2 h-10 rounded-md hover:bg-(--color-bg-button-hover) transition-colors"
                    aria-label="Toggle dark mode"
                >
                    {isDark ? <LightIcon /> : <DarkIcon />}
                </button>

                {isLoggedIn && (
                     <UserDropdown user={currentUser} onLogout={handleLogout} showName={false} isMobile={true} />
                )}

                {/* Login always visible */}
                {!isLoggedIn && (
                    <button
                        className="flex items-center justify-center rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-bold hover:bg-(--color-bg-button-hover) transition-colors"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleNavClick("login")}
                    >
                        Login
                    </button>
                )}

                {/* Hamburger */}
                <button
                    ref={toggleRef}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="p-2 rounded-md hover:bg-(--color-bg-button-hover) transition-colors"
                    aria-label="Toggle menu"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-6 w-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d={menuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}
                        />
                    </svg>
                </button>
            </div>

            {/* Mobile dropdown */}
            {menuOpen && (
                <div ref={menuRef} className="absolute top-full left-0 w-full bg-(--color-bg) border-t border-b border-(--color-border-muted) md:hidden flex flex-col px-4 py-2 shadow-lg">
                    <NavLinks isMobile />
                    {!isLoggedIn && (
                        <button
                            className="flex items-center justify-center rounded-lg h-10 px-4 mt-2 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold hover:bg-(--color-bg-button-primary-hover) transition-colors"
                            onClick={() => {
                                setMenuOpen(false);
                                navigateTo("download")
                            }}
                        >
                            Download
                        </button>
                    )}
                </div>
            )}
        </header>
    );
}
