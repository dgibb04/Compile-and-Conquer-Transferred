import Footer from "../Footer";
import { useNavigation } from "../../context/NavigationContext";

export default function MainPage() {
    const { navigateTo } = useNavigation();

    return (
        <div
            className="relative flex min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="layout-container flex flex-col flex-1">
                <div className="flex flex-1 justify-center px-4 sm:px-10 lg:px-40 py-6">
                    <div className="layout-content-container flex flex-col w-full max-w-[960px]">
                        <div className="flex flex-col gap-6 py-8 sm:py-12 lg:flex-row lg:gap-10">
                            <div
                                className="w-full aspect-video bg-cover bg-center rounded-lg lg:w-1/2"
                                style={{
                                    backgroundImage:
                                        'url("https://lh3.googleusercontent.com/aida-public/AB6AXuC5gdzmnT4J3Ka4omxDbQeLWk4NDaGUzEw1sY-X9KRqukJybhIcr2eTpd_LEbOXwmFLfAJJDGDqzDi4g7JZAhhcS1IYm6ORqcGJ1lOxJP1jW-C5v9TlxlJ7Nea-gwrNDbw5SAuP6CBMcCPe5y8qk-RL2AJ-22f62PQobVPSsKEe-VhAqoR3d3gR_AfYEciiHrYFgNhphgEg8uLdYNUVVHDgv6z6WkVkwOHMLXplxPYdsaKJpUuhErUaXIo6ZGd6IC2QLGrLey1Ypck")',
                                }}
                            ></div>
                            <div className="flex flex-col justify-center gap-6 lg:w-1/2">
                                <div className="flex flex-col gap-2 text-left">
                                    <h1 className="text-(--color-text) text-3xl sm:text-4xl font-black leading-tight">
                                        Revolutionize Your Academic Workflow
                                    </h1>
                                    <h2 className="text-(--color-text) text-sm sm:text-base font-normal leading-relaxed">
                                        StudyShare is a hybrid peer-to-peer platform designed for secure file sharing and real-time collaboration among students and researchers. Experience academic independence with enhanced privacy and control.
                                    </h2>
                                </div>
                                <div className="flex flex-wrap gap-3">
                                    <button
                                        onClick={() => navigateTo("download")}
                                        className="flex items-center justify-center rounded-lg h-10 sm:h-12 px-4 sm:px-5 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm sm:text-base font-bold hover:bg-(--color-bg-button-primary-hover)"
                                    >
                                        Download Desktop App
                                    </button>
                                    <button
                                        onClick={() => navigateTo("login")}
                                        className="flex items-center justify-center rounded-lg h-10 sm:h-12 px-4 sm:px-5 bg-(--color-bg-button) text-(--color-text) text-sm sm:text-base font-bold hover:bg-(--color-bg-button-hover)"
                                    >
                                        Login to Browser Version
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col gap-8 px-2 sm:px-4 py-8 sm:py-12">
                            <div className="flex flex-col gap-3">
                                <h1 className="text-(--color-text) text-2xl sm:text-3xl font-bold leading-tight max-w-[720px]">
                                    Key Features
                                </h1>
                                <p className="text-(--color-text) text-base font-normal leading-normal max-w-[720px]">
                                    ScholarShare offers a suite of tools designed to enhance your academic experience.
                                </p>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-4">
                                    <div className="text-(--color-text)">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M208,40H48A16,16,0,0,0,32,56v58.78c0,89.61,75.82,119.34,91,124.39a15.53,15.53,0,0,0,10,0c15.2-5.05,91-34.78,91-124.39V56A16,16,0,0,0,208,40Zm0,74.79c0,78.42-66.35,104.62-80,109.18-13.53-4.51-80-30.69-80-109.18V56H208ZM82.34,141.66a8,8,0,0,1,11.32-11.32L112,148.68l50.34-50.34a8,8,0,0,1,11.32,11.32l-56,56a8,8,0,0,1-11.32,0Z" />
                                        </svg>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <h2 className="text-(--color-text) text-base font-bold leading-tight">
                                            Secure P2P File Sharing
                                        </h2>
                                        <p className="text-(--color-text-muted) text-sm leading-normal">
                                            Share files directly with peers, ensuring privacy and control over your data. No reliance on centralized servers.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-4">
                                    <div className="text-(--color-text)">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M244.8,150.4a8,8,0,0,1-11.2-1.6A51.6,51.6,0,0,0,192,128a8,8,0,0,1-7.37-4.89,8,8,0,0,1,0-6.22A8,8,0,0,1,192,112a24,24,0,1,0-23.24-30,8,8,0,1,1-15.5-4A40,40,0,1,1,219,117.51a67.94,67.94,0,0,1,27.43,21.68A8,8,0,0,1,244.8,150.4ZM190.92,212a8,8,0,1,1-13.84,8,57,57,0,0,0-98.16,0,8,8,0,1,1-13.84-8,72.06,72.06,0,0,1,33.74-29.92,48,48,0,1,1,58.36,0A72.06,72.06,0,0,1,190.92,212ZM128,176a32,32,0,1,0-32-32A32,32,0,0,0,128,176Z" />
                                        </svg>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <h2 className="text-(--color-text) text-base font-bold leading-tight">
                                            Real-Time Collaboration
                                        </h2>
                                        <p className="text-(--color-text-muted) text-sm leading-normal">
                                            Collaborate on documents with multiple users, streamlining teamwork and boosting efficiency.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-3 rounded-lg border border-(--color-border) bg-(--color-bg) p-4">
                                    <div className="text-(--color-text)">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160ZM200,216H56V40h88V88a8,8,0,0,0,8,8h48V216Z" />
                                        </svg>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <h2 className="text-(--color-text) text-base font-bold leading-tight">
                                            Academic Independence
                                        </h2>
                                        <p className="text-(--color-text-muted) text-sm leading-normal">
                                            Maintain full ownership of your research and data, free from institutional or third-party control.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <Footer />
                    </div>
                </div>
            </div>
        </div>
    );
}