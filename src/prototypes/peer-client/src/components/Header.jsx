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
                className="cursor-pointer flex items-center gap-2 p-1 pr-2 rounded-lg hover:bg-(--color-bg-hover) transition-colors border border-transparent hover:border-(--color-border-strong)"
            >
                <div className="size-8 rounded-full bg-(--color-bg-inverted) text-(--color-text-inverted) font-semibold flex items-center justify-center uppercase border border-(--color-border-strong)">
                    {userInitial}
                </div>
                {showName && (
                   <p className="text-(--color-text-strong) text-sm font-semibold max-w-[150px] truncate">{displayName}</p>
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
                        ? "absolute left-0 top-full w-full bg-(--color-bg-card) border-t border-b border-(--color-border) shadow-lg z-50 flex flex-col py-2"
                        : "absolute right-0 top-full mt-2 w-56 bg-(--color-bg-card) border border-(--color-border) rounded-lg shadow-xl py-1 z-50"
                    }
                >
                    <div className={`${isMobile ? "px-5" : "px-4"} py-3 ${isMobile ? "" : "border-b border-(--color-border)"}`}>
                        <p className="text-xs text-(--color-text-muted)">Signed in as</p>
                        <p className="text-sm font-bold text-(--color-text-strong) truncate">{displayName}</p>
                    </div>
                    <button
                         onClick={() => {
                             onLogout();
                             setIsOpen(false);
                         }}
                         className={`w-full text-left font-medium text-(--color-text) hover:bg-(--color-bg-hover) flex items-center gap-2 transition-colors ${
                             isMobile 
                             ? "px-5 py-3 text-base border-t border-(--color-border)" 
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
            if (window.innerWidth >= 1024) setMenuOpen(false); // lg breakpoint is 1024px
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
        <svg xmlns="http://www.w3.org/2000/svg" height="18px" viewBox="0 -960 960 960" width="18px" fill="currentColor">
            <path d="M480-760q-17 0-28.5-11.5T440-800v-80q0-17 11.5-28.5T480-920q17 0 28.5 11.5T520-880v80q0 17-11.5 28.5T480-760Zm198 82q-11-11-11-27.5t11-28.5l56-57q12-12 28.5-12t28.5 12q11 11 11 28t-11 28l-57 57q-11 11-28 11t-28-11Zm122 238q-17 0-28.5-11.5T760-480q0-17 11.5-28.5T800-520h80q17 0 28.5 11.5T920-480q0 17-11.5 28.5T880-440h-80ZM480-40q-17 0-28.5-11.5T440-80v-80q0-17 11.5-28.5T480-200q17 0 28.5 11.5T520-160v80q0 17-11.5 28.5T480-40ZM226-678l-57-56q-12-12-12-29t12-28q11-11 28-11t28 11l57 57q11 11 11 28t-11 28q-12 11-28 11t-28-11Zm508 509-56-57q-11-12-11-28.5t11-27.5q11-11 27.5-11t28.5 11l57 56q12 11 11.5 28T791-169q-12 12-29 12t-28-12ZM80-440q-17 0-28.5-11.5T40-480q0-17 11.5-28.5T80-520h80q17 0 28.5 11.5T200-480q0 17-11.5 28.5T160-440H80Zm89 271q-11-11-11-28t11-28l57-57q11-11 27.5-11t28.5 11q12 12 12 28.5T282-225l-56 56q-12 12-29 12t-28-12Zm311-71q-100 0-170-70t-70-170q0-100 70-170t170-70q100 0 170 70t70 170q0 100-70 170t-170 70Zm0-80q66 0 113-47t47-113q0-66-47-113t-113-47q-66 0-113 47t-47 113q0 66 47 113t113 47Zm0-160Z" />
        </svg>
    );

    const DarkIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" height="18px" viewBox="0 -960 960 960" width="18px" fill="currentColor">
            <path d="M484-80q-84 0-157.5-32t-128-86.5Q144-253 112-326.5T80-484q0-128 72-232t193-146q22-8 41 5.5t18 36.5q-3 85 27 162t90 137q60 60 137 90t162 27q26-1 38.5 17.5T863-345q-44 120-147.5 192.5T484-80Zm0-80q88 0 163-44t118-121q-86-8-163-43.5T464-465q-61-61-97-138t-43-163q-77 43-120.5 118.5T160-484q0 135 94.5 229.5T484-160Zm-20-305Z" />
        </svg>
    );

    const NavLink = ({ page, label, className = "" }) => (
        <button
            onClick={() => handleNavClick(page)}
            className={`cursor-pointer text-[13px] font-semibold uppercase tracking-wider hover:text-(--color-text) transition-colors ${currentPage === page ? "text-(--color-text-strong)" : "text-(--color-text-muted)"} ${className}`}
        >
            {label}
        </button>
    );

    const NavLinks = ({ isMobile = false }) => (
        <div className={isMobile ? "flex flex-col gap-4" : "flex items-center gap-10"}>
            {isLoggedIn ? (
                <>
                    <NavLink page="myfiles" label="My Files" />
                    <NavLink page="sharedfiles" label="Shared Files" />
                    <NavLink page={GROUP_ROUTES.list} label="Groups" />
                    <NavLink page="upload" label="Upload" />
                    <NavLink page="support" label="Support" />
                </>
            ) : (
                <>
                    <NavLink page="download" label="Download" />
                    <NavLink page="register" label="Register" />
                    <NavLink page="support" label="Support" />
                </>
            )}
        </div>
    );

    return (
        <header className="fixed top-0 left-0 right-0 z-50 border-b border-(--color-border) bg-(--color-bg-header) backdrop-blur-xl transition-colors duration-300">
            <div className="max-w-7xl mx-auto px-6 lg:px-12">
                <div className="flex items-center justify-between h-20">
                    {/* Logo Area */}
                    <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigateTo("home")}>
                        <div className="flex items-center justify-center size-9 bg-(--color-bg-inverted) text-(--color-text-inverted) rounded-sm transition-colors duration-300">
                            <span className="material-symbols-rounded text-xl">network_node</span>
                        </div>
                        <span className="text-xl font-medium tracking-tight text-(--color-text-strong)">
                            Study<span className="font-bold">Share</span>
                        </span>
                    </div>

                    {/* Desktop Navigation */}
                    <nav className="hidden lg:flex flex-1 justify-center">
                        <NavLinks />
                    </nav>

                    {/* Right Side: Dark Toggle + User/Actions */}
                    <div className="hidden lg:flex items-center gap-6">
                        <button
                            onClick={toggleDark}
                            className="cursor-pointer flex items-center justify-center size-9 rounded-full border border-(--color-border-strong) text-(--color-text-muted) hover:text-(--color-text-strong) hover:bg-(--color-bg-hover) transition-colors"
                            aria-label="Toggle Dark Mode"
                        >
                            {isDark ? <LightIcon /> : <DarkIcon />}
                        </button>
                        
                        {isLoggedIn ? (
                            <UserDropdown user={currentUser} onLogout={handleLogout} />
                        ) : (
                            <div className="flex items-center gap-6">
                                {/* Only show login if not logged in */}
                                <button 
                                    onClick={() => navigateTo("login")}
                                    className="cursor-pointer bg-accent hover:bg-accent/90 text-white text-[13px] font-bold uppercase tracking-widest px-6 py-3 rounded-sm transition-all shadow-sm"
                                >
                                    Login
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Mobile Controls */}
                    <div className="lg:hidden flex items-center gap-4">
                        <button
                            onClick={toggleDark}
                            className="flex items-center justify-center size-9 rounded-full border border-(--color-border-strong) text-(--color-text-muted) hover:text-(--color-text-strong) hover:bg-(--color-bg-hover) transition-colors"
                        >
                            {isDark ? <LightIcon /> : <DarkIcon />}
                        </button>

                        <button
                            ref={toggleRef}
                            onClick={() => setMenuOpen(!menuOpen)}
                            className="p-2 rounded-md hover:bg-(--color-bg-hover) transition-colors text-(--color-text-muted)"
                            aria-label="Toggle menu"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={menuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu */}
            {menuOpen && (
                <div ref={menuRef} className="lg:hidden absolute top-20 left-0 w-full bg-(--color-bg-card) border-b border-(--color-border) flex flex-col px-6 py-6 shadow-xl z-40">
                    <NavLinks isMobile />
                    <div className="mt-6 pt-6 border-t border-(--color-border) flex flex-col gap-4">
                        {isLoggedIn ? (
                            <UserDropdown user={currentUser} onLogout={handleLogout} isMobile={true} />
                        ) : (
                            <>
                                <button 
                                    onClick={() => { setMenuOpen(false); navigateTo("download"); }}
                                    className="w-full text-center py-2 text-[13px] font-semibold uppercase tracking-wider text-(--color-text-muted) hover:text-accent transition-colors"
                                >
                                    Download
                                </button>
                                <button 
                                    onClick={() => { setMenuOpen(false); navigateTo("login"); }}
                                    className="w-full bg-accent hover:bg-accent/90 text-(--color-text-inverted) text-[13px] font-bold uppercase tracking-widest px-6 py-3 rounded-sm transition-all shadow-sm"
                                >
                                    Login
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}