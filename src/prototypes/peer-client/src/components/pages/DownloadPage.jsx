import { useEffect, useState } from "react";

export default function DownloadPage() {
    const [isMobile, setIsMobile] = useState(false);
    const [platform, setPlatform] = useState("Unknown");

    useEffect(() => {
        const userAgent = navigator.userAgent;
        const mobile = /Mobi|Android|iPhone|iPad|iPod|Windows Phone/i.test(userAgent);
        setIsMobile(mobile);

        if (userAgent.indexOf("Win") !== -1) setPlatform("Windows");
        else if (userAgent.indexOf("Mac") !== -1) setPlatform("macOS");
        else if (userAgent.indexOf("Linux") !== -1) setPlatform("Linux");
    }, []);

    const handleDownload = () => {
        // Replace with your actual file path
        console.log("Downloading for " + platform);
        // window.location.href = "/release/0.0.0/Compile-and-Conquer-0.0.0-mac.zip";
    };

    return (
        
            <section className="relative grow flex flex-col justify-center items-center px-6 lg:px-12 border-b border-(--color-border) overflow-hidden transition-colors duration-300 py-20">
                <div
                    className="absolute inset-0 -z-10 transition-opacity duration-300"
                    style={{
                        opacity: 'var(--opacity-hero-grid)',
                        backgroundImage: 'radial-gradient(var(--color-hero-grid) 1px, transparent 1px)',
                        backgroundSize: '40px 40px',
                    }}
                />
                
                <div className="max-w-4xl w-full text-center">
                    
                    <h1 className="text-5xl md:text-7xl font-light tracking-tighter text-(--color-text-strong) leading-[0.9] mb-8 transition-colors duration-300">
                        Download the <span className="font-medium">Client.</span>
                    </h1>
                    
                    <p className="mt-6 text-xl text-(--color-text-muted) max-w-2xl mx-auto font-light leading-relaxed transition-colors duration-300 mb-12">
                        Install the StudyShare peer client to begin sharing and synchronizing large datasets with your institution's private network.
                    </p>

                    {isMobile ? (
                        <div className="max-w-md mx-auto bg-(--color-bg-card) border border-(--color-border) rounded-sm p-8 shadow-sm">
                            <span className="material-symbols-rounded text-accent text-3xl mb-4">smartphone</span>
                            <h3 className="text-lg font-bold text-(--color-text-strong) mb-2">Desktop Required</h3>
                            <p className="text-sm text-(--color-text-muted) leading-relaxed">
                                The StudyShare node software requires a desktop environment to maintain persistent P2P connections. Please visit this page from a computer.
                            </p>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center gap-6">
                            <button
                                onClick={handleDownload}
                                className="w-full sm:w-auto px-12 py-5 bg-(--color-bg-inverted) text-(--color-text-inverted) text-[14px] font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-inverted-hover) transition-all flex items-center justify-center gap-3 shadow-lg"
                            >
                                <span className="material-symbols-rounded text-[20px]">download</span>
                                Download for {platform}
                            </button>
                            
                            <div className="text-[11px] text-(--color-text-tertiary) uppercase tracking-widest font-mono">
                                SHA-256 Verified • 64-bit Architecture
                            </div>

                            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8 text-left max-w-3xl w-full border-t border-(--color-border) pt-12">
                                <div>
                                    <h4 className="font-bold text-(--color-text-strong) mb-2 flex items-center gap-2">
                                        <span className="material-symbols-rounded text-accent text-sm">terminal</span>
                                        macOS
                                    </h4>
                                    <p className="text-xs text-(--color-text-muted) font-mono">Universal Binary (Intel/Apple Silicon) <br/> macOS 12.0+</p>
                                </div>
                                <div>
                                    <h4 className="font-bold text-(--color-text-strong) mb-2 flex items-center gap-2">
                                        <span className="material-symbols-rounded text-accent text-sm">window</span>
                                        Windows
                                    </h4>
                                    <p className="text-xs text-(--color-text-muted) font-mono">MSI Installer <br/> Windows 10/11 (x64)</p>
                                </div>
                                <div>
                                    <h4 className="font-bold text-(--color-text-strong) mb-2 flex items-center gap-2">
                                        <span className="material-symbols-rounded text-accent text-sm">deployed_code</span>
                                        Linux
                                    </h4>
                                    <p className="text-xs text-(--color-text-muted) font-mono">AppImage / .deb <br/> Ubuntu 20.04+, Fedora 36+</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        
    );
}