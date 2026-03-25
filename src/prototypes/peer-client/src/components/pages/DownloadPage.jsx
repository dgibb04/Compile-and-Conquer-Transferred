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
        console.log("Downloading for " + platform);
        let fileUrl = "";
        if (platform === "macOS") {
            fileUrl = "/release/0.0.3/StudyShare-Mac-0.0.3-Installer.dmg";
        } else if (platform === "Windows") {
            fileUrl = "/release/0.0.3/StudyShare-Windows-0.0.3-Setup.exe";
        } else {
            alert(`Downloads for ${platform} are not yet available.`);
            return;
        }
        const link = document.createElement("a");
        link.href = fileUrl;
        link.download = "";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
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
                            
                            

                            {platform === "macOS" && (
                                <div className="mt-6 p-4 bg-(--color-bg-card) border border-(--color-border) rounded-sm text-left max-w-lg w-full">
                                    <h4 className="flex items-center gap-2 text-sm font-bold text-(--color-text-strong) mb-2">
                                        <span className="material-symbols-rounded text-accent text-sm">security</span>
                                        macOS Gatekeeper Bypass
                                    </h4>
                                    <p className="text-xs text-(--color-text-muted) leading-relaxed mb-3">
                                        If macOS prevents you from opening the app with a warning that it cannot be opened or is damaged, drag it to Applications, then run this command in your Terminal to clear the quarantine flag:
                                    </p>
                                    <div className="bg-[#1a1b26] p-3 rounded-sm flex items-center justify-between group">
                                        <code className="text-[11px] text-green-400 font-mono">
                                            xattr -cr /Applications/StudyShare.app
                                        </code>
                                    </div>
                                </div>
                            )}

                            <div className="mt-12 flex flex-col md:flex-row justify-center md:gap-32 gap-8 text-left max-w-2xl w-full border-t border-(--color-border) pt-12">
                                <div>
                                    <h4 className="font-bold text-(--color-text-strong) mb-2 flex items-center gap-2">
                                        <span className="material-symbols-rounded text-accent text-sm">terminal</span>
                                        macOS
                                    </h4>
                                    <p className="text-xs text-(--color-text-muted) font-mono">Apple Silicon (ARM64) <br/> macOS 10.15+</p>
                                </div>
                                <div>
                                    <h4 className="font-bold text-(--color-text-strong) mb-2 flex items-center gap-2">
                                        <span className="material-symbols-rounded text-accent text-sm">window</span>
                                        Windows
                                    </h4>
                                    <p className="text-xs text-(--color-text-muted) font-mono">Setup Executable (.exe) <br/> Windows 10/11 (x64)</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        
    );
}