import { useEffect, useState } from "react";

export default function DownloadPage() {
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const mobile = /Mobi|Android|iPhone|iPad|iPod|Windows Phone/i.test(
            navigator.userAgent
        );
        setIsMobile(mobile);
    }, []);

    const handleDownload = () => {
        // Replace with your actual file path
        console.log("Replace with download logic here")
        //window.location.href = "/downloads/MyAppInstaller.exe";
    };

    return (
        <div
            className="relative flex min-h-[calc(100vh-65px)] w-full flex-col items-center justify-start bg-(--color-bg) text-center pt-20 px-6 py-10"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="max-w-lg w-full">
                <h1 className="text-3xl font-bold mb-4 text-(--color-text)">
                    Download
                </h1>
                <p className="text-(--color-text-secondary) mb-8">
                    Get the desktop version of our app for the best experience.
                </p>

                {isMobile ? (
                    <div className="bg-(--color-bg-secondary) border border-(--color-border) rounded-2xl p-6 shadow-sm">
                        <p className="text-lg text-(--color-text)">
                            The desktop app is not available on mobile devices.
                        </p>
                        <p className="text-sm text-(--color-text-secondary) mt-2">
                            Please visit this page from a desktop computer to download.
                        </p>
                    </div>
                ) : (
                    <div className="flex justify-center items-center w-full">

                        <button
                            onClick={handleDownload}
                            className="flex items-center justify-center gap-2 bg-(--color-accent)
                       hover:bg-(--color-bg-button-primary-hover) transition-opacity px-8 py-4 text-lg font-medium
                       text-white rounded-2xl shadow-md focus:outline-none"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="w-5 h-5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4"
                                />
                            </svg>
                            Download for Desktop
                        </button>
                    </div >
                )}
            </div>
        </div>
    );
}