import Header from './Header';

export default function MainPage({ onNavClick, currentPage, isLoggedIn }) {
    const handleDownload = () => {
        // Handle desktop app download
        console.log('Download desktop app');
    };

    const handleBrowserLogin = () => {
        // Handle browser version login
        console.log('Login to browser version');
    };

    return (
        <div
            className="relative flex h-auto min-h-screen w-full flex-col bg-[var(--color-bg)] group/design-root overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="layout-container flex h-full grow flex-col">
                <Header onNavClick={onNavClick} currentPage={currentPage} isLoggedIn={isLoggedIn} />
                <div className="px-40 flex flex-1 justify-center py-5">
                    <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
                        {/* Hero Section */}
                        <div className="@container">
                            <div className="flex flex-col gap-6 px-4 py-10 @[480px]:gap-8 @[864px]:flex-row">
                                <div
                                    className="w-full bg-center bg-no-repeat aspect-video bg-cover rounded-lg @[480px]:h-auto @[480px]:min-w-[400px] @[864px]:w-full"
                                    style={{
                                        backgroundImage:
                                            'url("https://lh3.googleusercontent.com/aida-public/AB6AXuC5gdzmnT4J3Ka4omxDbQeLWk4NDaGUzEw1sY-X9KRqukJybhIcr2eTpd_LEbOXwmFLfAJJDGDqzDi4g7JZAhhcS1IYm6ORqcGJ1lOxJP1jW-C5v9TlxlJ7Nea-gwrNDbw5SAuP6CBMcCPe5y8qk-RL2AJ-22f62PQobVPSsKEe-VhAqoR3d3gR_AfYEciiHrYFgNhphgEg8uLdYNUVVHDgv6z6WkVkwOHMLXplxPYdsaKJpUuhErUaXIo6ZGd6IC2QLGrLey1Ypck")',
                                    }}
                                ></div>
                                <div className="flex flex-col gap-6 @[480px]:min-w-[400px] @[480px]:gap-8 @[864px]:justify-center">
                                    <div className="flex flex-col gap-2 text-left">
                                        <h1 className="text-[var(--color-text)] text-4xl font-black leading-tight tracking-[-0.033em] @[480px]:text-5xl @[480px]:font-black @[480px]:leading-tight @[480px]:tracking-[-0.033em]">
                                            Revolutionize Your Academic Workflow
                                        </h1>
                                        <h2 className="text-[var(--color-text)] text-sm font-normal leading-normal @[480px]:text-base @[480px]:font-normal @[480px]:leading-normal">
                                            ScholarShare is a hybrid peer-to-peer platform designed for secure file sharing and real-time collaboration among students and researchers. Experience academic independence with enhanced privacy and control.
                                        </h2>
                                    </div>
                                    <div className="flex-wrap gap-3 flex">
                                        <button
                                            onClick={handleDownload}
                                            className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 @[480px]:h-12 @[480px]:px-5 bg-[var(--color-bg-button-primary)] text-[var(--color-text-on-primary)] text-sm font-bold leading-normal tracking-[0.015em] @[480px]:text-base @[480px]:font-bold @[480px]:leading-normal @[480px]:tracking-[0.015em]"
                                        >
                                            <span className="truncate">Download Desktop App</span>
                                        </button>
                                        <button
                                            onClick={handleBrowserLogin}
                                            className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 @[480px]:h-12 @[480px]:px-5 bg-[var(--color-bg-button)] text-[var(--color-text)] text-sm font-bold leading-normal tracking-[0.015em] @[480px]:text-base @[480px]:font-bold @[480px]:leading-normal @[480px]:tracking-[0.015em]"
                                        >
                                            <span className="truncate">Login to Browser Version</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Key Features Section */}
                        <div className="flex flex-col gap-10 px-4 py-10 @container">
                            <div className="flex flex-col gap-4">
                                <h1 className="text-[var(--color-text)] tracking-light text-[32px] font-bold leading-tight @[480px]:text-4xl @[480px]:font-black @[480px]:leading-tight @[480px]:tracking-[-0.033em] max-w-[720px]">
                                    Key Features
                                </h1>
                                <p className="text-[var(--color-text)] text-base font-normal leading-normal max-w-[720px]">
                                    ScholarShare offers a suite of tools designed to enhance your academic experience.
                                </p>
                            </div>
                            <div className="grid grid-cols-[repeat(auto-fit,minmax(158px,1fr))] gap-3 p-0">
                                <div className="flex flex-1 gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-4 flex-col">
                                    <div className="text-[var(--color-text)]" data-icon="ShieldCheck" data-size="24px" data-weight="regular">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M208,40H48A16,16,0,0,0,32,56v58.78c0,89.61,75.82,119.34,91,124.39a15.53,15.53,0,0,0,10,0c15.2-5.05,91-34.78,91-124.39V56A16,16,0,0,0,208,40Zm0,74.79c0,78.42-66.35,104.62-80,109.18-13.53-4.51-80-30.69-80-109.18V56H208ZM82.34,141.66a8,8,0,0,1,11.32-11.32L112,148.68l50.34-50.34a8,8,0,0,1,11.32,11.32l-56,56a8,8,0,0,1-11.32,0Z" />
                                        </svg>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <h2 className="text-[var(--color-text)] text-base font-bold leading-tight">Secure P2P File Sharing</h2>
                                        <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal">
                                            Share files directly with peers, ensuring privacy and control over your data. No more reliance on centralized servers.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-1 gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-4 flex-col">
                                    <div className="text-[var(--color-text)]" data-icon="UsersThree" data-size="24px" data-weight="regular">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M244.8,150.4a8,8,0,0,1-11.2-1.6A51.6,51.6,0,0,0,192,128a8,8,0,0,1-7.37-4.89,8,8,0,0,1,0-6.22A8,8,0,0,1,192,112a24,24,0,1,0-23.24-30,8,8,0,1,1-15.5-4A40,40,0,1,1,219,117.51a67.94,67.94,0,0,1,27.43,21.68A8,8,0,0,1,244.8,150.4ZM190.92,212a8,8,0,1,1-13.84,8,57,57,0,0,0-98.16,0,8,8,0,1,1-13.84-8,72.06,72.06,0,0,1,33.74-29.92,48,48,0,1,1,58.36,0A72.06,72.06,0,0,1,190.92,212ZM128,176a32,32,0,1,0-32-32A32,32,0,0,0,128,176ZM72,120a8,8,0,0,0-8-8A24,24,0,1,1,87.24,82a8,8,0,1,0,15.5-4A40,40,0,1,0,37,117.51,67.94,67.94,0,0,0,9.6,139.19a8,8,0,1,0,12.8,9.61A51.6,51.6,0,0,1,64,128,8,8,0,0,0,72,120Z" />
                                        </svg>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <h2 className="text-[var(--color-text)] text-base font-bold leading-tight">Real-Time Collaboration</h2>
                                        <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal">
                                            Collaborate on documents in real-time with multiple users, streamlining teamwork and improving efficiency.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-1 gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-4 flex-col">
                                    <div className="text-[var(--color-text)]" data-icon="File" data-size="24px" data-weight="regular">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160ZM200,216H56V40h88V88a8,8,0,0,0,8,8h48V216Z" />
                                        </svg>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <h2 className="text-[var(--color-text)] text-base font-bold leading-tight">Academic Independence</h2>
                                        <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal">
                                            Maintain full ownership of your research and data, free from institutional constraints and third-party interference.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Testimonials Section */}
                        <h2 className="text-[var(--color-text)] text-[22px] font-bold leading-tight tracking-[-0.015em] px-4 pb-3 pt-5">
                            What Our Users Say
                        </h2>
                        <div className="flex overflow-y-auto [-ms-scrollbar-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            <div className="flex items-stretch p-4 gap-3">
                                <div className="flex h-full flex-1 flex-col gap-4 rounded-lg min-w-40">
                                    <div
                                        className="w-full bg-center bg-no-repeat aspect-square bg-cover rounded-lg flex flex-col"
                                        style={{
                                            backgroundImage:
                                                'url("https://lh3.googleusercontent.com/aida-public/AB6AXuAfM4gcDyTu7JCdZ6tvLVmGhbVbUWOFU9zOibT9zWqbjJcPb7zhL1yQxNxc4WXaExTchYmGi2CAY57eTpzhH6npMuo64W8v95eCTg8n2JIUfZRqh9Pp0C9-4ufHGM1X6KhPNIdcyBv3rLxmSK6Uo1Bcy4N9pypKI3JL973h_-ntksNo4aAyIysXOgrymGglIp55L4a8EbCcKI89jJZQovc_foee7n-lalTnkg4M5atL8lIhXE4-tyq-jWf1taEyvZTG7R_TQoCFrHM")',
                                        }}
                                    ></div>
                                    <div>
                                        <p className="text-[var(--color-text)] text-base font-medium leading-normal">
                                            "ScholarShare has transformed how I collaborate with my research team. The secure sharing and real-time editing features are invaluable."
                                        </p>
                                        <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal">Dr. Anya Sharma, Research Fellow</p>
                                    </div>
                                </div>
                                <div className="flex h-full flex-1 flex-col gap-4 rounded-lg min-w-40">
                                    <div
                                        className="w-full bg-center bg-no-repeat aspect-square bg-cover rounded-lg flex flex-col"
                                        style={{
                                            backgroundImage:
                                                'url("https://lh3.googleusercontent.com/aida-public/AB6AXuAp0Nba1zP2sZ2QhoqEUXAtRYctcdp0yrXJBh_SfkbDTDhKZGsE1zvUEg30nND2tPbD2m1p2D3JcqcXui5n5vIXtcaIfgyP5GedJ-A5GAYA3fom3LKGVDRgH4IJ6gsFtgxOsGo36jdh6benPAfr0kEFLP3M6iphNYw6xDK-DF3oAyVQcdEBmh4tZq4j_XNlCKwzr2YiDyBWjsuX6zKHdg4FaALI1IVAbwEw41m2IueIc5E0PnfmHyliVKsG6iJVBOmqZ7z4QU-ODhQ")',
                                        }}
                                    ></div>
                                    <div>
                                        <p className="text-[var(--color-text)] text-base font-medium leading-normal">
                                            "I appreciate the privacy and control ScholarShare offers. It's a game-changer for academic file sharing."
                                        </p>
                                        <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal">Ethan Carter, PhD Candidate</p>
                                    </div>
                                </div>
                                <div className="flex h-full flex-1 flex-col gap-4 rounded-lg min-w-40">
                                    <div
                                        className="w-full bg-center bg-no-repeat aspect-square bg-cover rounded-lg flex flex-col"
                                        style={{
                                            backgroundImage:
                                                'url("https://lh3.googleusercontent.com/aida-public/AB6AXuDzbEGoaBVOXLJM5Na-d2KdRYaAUxqHb8-_0dVCyNxrdBHAFtFrLTxCIaW-LMXeRqdY45vYZzVY23AK8370nzXRxi7yIRYy4yt1K1xBjrbTYlx-DTIgIFVZaxRtlqcs5WP6I7tmfBfzpNqo-S2vTI2p2XT8PlN7IpCE9XOFYrlvtUgt6qVfe81tPwJCgacyRQBoPZQn6GS8v44W1ajtcQzaxyhBzufMk8EqyVI35zBJotMuWJCz6LeI1_s1KA6Dw-UUjvXKomMeA3Y")',
                                        }}
                                    ></div>
                                    <div>
                                        <p className="text-[var(--color-text)] text-base font-medium leading-normal">
                                            "The platform is intuitive and efficient. It's become an essential tool for my studies and group projects."
                                        </p>
                                        <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal">Olivia Bennett, Undergraduate Student</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                {/* Footer */}
                <footer className="flex justify-center">
                    <div className="flex max-w-[960px] flex-1 flex-col">
                        <footer className="flex flex-col gap-6 px-5 py-10 text-center @container">
                            <div className="flex flex-wrap items-center justify-center gap-6 @[480px]:flex-row @[480px]:justify-around">
                                <a className="text-[var(--color-text-muted)] text-base font-normal leading-normal min-w-40" href="#">
                                    About Us
                                </a>
                                <a className="text-[var(--color-text-muted)] text-base font-normal leading-normal min-w-40" href="#">
                                    Privacy Policy
                                </a>
                                <a className="text-[var(--color-text-muted)] text-base font-normal leading-normal min-w-40" href="#">
                                    Terms of Service
                                </a>
                                <a className="text-[var(--color-text-muted)] text-base font-normal leading-normal min-w-40" href="#">
                                    Contact
                                </a>
                            </div>
                            <p className="text-[var(--color-text-muted)] text-base font-normal leading-normal">© 2024 ScholarShare. All rights reserved.</p>
                        </footer>
                    </div>
                </footer>
            </div>
        </div>
    );
}

