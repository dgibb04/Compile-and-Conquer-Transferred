import { useState, useEffect } from "react";
import './App.css'
import Header from './components/Header';
import MainPage from './components/MainPage';
import LoginPage from './components/LoginPage';
import SupportPage from './components/SupportPage';
import MyFilesPage from './components/MyFilesPage';
import SharedFilesPage from './components/SharedFilesPage';

const App = () => {
    // Current page being shown
    const [currentPage, setCurrentPage] = useState("main");
    // Login state - in a real app, this would come from authentication
    const [isLoggedIn, setIsLoggedIn] = useState(false);

    // Helper to allow browser nav with forward / back
    const navigateTo = (page) => {
        if (page === currentPage) return;
        setCurrentPage(page);
        window.history.pushState({ page }, "", `/${page === "main" ? "" : page}`);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    // Listen for browser nav
    useEffect(() => {
        const handlePopState = (event) => {
            const page = event.state?.page || "main";
            setCurrentPage(page);
        };

        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, []);
    
    // Init for page based on path
    useEffect(() => {
        const path = window.location.pathname.slice(1);
        const validPages = ["main", "login", "help", "myfiles", "sharedfiles"];
        setCurrentPage(validPages.includes(path) ? path : "main");
    }, []);

    return (
        <>
            <Header onNavClick={navigateTo} currentPage={currentPage} isLoggedIn={isLoggedIn} />
            {currentPage === "main" && <MainPage onNavClick={navigateTo} currentPage={currentPage} isLoggedIn={isLoggedIn} />}
            {currentPage === "login" && <LoginPage onNavClick={navigateTo} currentPage={currentPage} isLoggedIn={isLoggedIn} />}
            {currentPage === "help" && <SupportPage onNavClick={navigateTo} currentPage={currentPage} isLoggedIn={isLoggedIn} />}
            {currentPage === "myfiles" && <MyFilesPage onNavClick={navigateTo} currentPage={currentPage} isLoggedIn={isLoggedIn} />}
            {currentPage === "sharedfiles" && <SharedFilesPage onNavClick={navigateTo} currentPage={currentPage} isLoggedIn={isLoggedIn} />}
        </>
    );
}

export default App