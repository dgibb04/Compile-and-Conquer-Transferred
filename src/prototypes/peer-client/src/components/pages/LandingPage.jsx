import { useNavigation } from "../../context/NavigationContext";

export default function LandingPage() {
    const { navigateTo } = useNavigation();
    return (
        <div className="bg-(--color-bg) text-(--color-text) antialiased font-sans min-h-screen transition-colors duration-300">
            <section className="relative min-h-[90vh] flex flex-col justify-center px-6 lg:px-12 border-b border-(--color-border) overflow-hidden transition-colors duration-300">
                <div
                    className="absolute inset-0 -z-10 transition-opacity duration-300"
                    style={{
                        opacity: 'var(--opacity-hero-grid)',
                        backgroundImage: 'radial-gradient(var(--color-hero-grid) 1px, transparent 1px)',
                        backgroundSize: '40px 40px',
                    }}
                />
                <div className="max-w-5xl mx-auto text-center">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-(--color-border-strong) bg-(--color-bg-muted) mb-10 transition-colors duration-300">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-accent"></span>
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-muted)">
                            Try out the demo here
                        </span>
                    </div>
                    <h1 className="text-6xl md:text-8xl font-light tracking-tighter text-(--color-text-strong) leading-[0.9] mb-8 transition-colors duration-300">
                        A Hybrid Environment for <span className="font-medium">Academic Collaboration.</span>
                    </h1>
                    <p className="mt-8 text-xl text-(--color-text-muted) max-w-3xl mx-auto font-light leading-relaxed transition-colors duration-300">
                        A high-performance P2P development platform with centralized coordination. Secure file sharing, real-time collaboration, and institutional-grade control.
                    </p>
                    <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4">
                        <button 
                            onClick={() => navigateTo("download")}
                            className="w-full sm:w-auto px-10 py-4 bg-accent hover:bg-accent/90 text-white text-[14px] font-bold uppercase tracking-widest rounded-sm transition-all flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                        >
                            <span className="material-symbols-rounded text-[18px]">download</span>
                            Download the App
                        </button>
                        <button 
                            onClick={() => navigateTo("login")}
                            className="w-full sm:w-auto px-10 py-4 border border-(--color-border-strong) text-(--color-text-strong) text-[14px] font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-hover) transition-all flex items-center justify-center gap-3"
                        >
                            <span className="material-symbols-rounded text-[18px]">login</span>
                            Login Online
                        </button>
                    </div>
                    <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 border-t border-(--color-border) pt-12 transition-colors duration-300">
                        <div className="text-left">
                            <div className="text-2xl font-bold font-mono text-(--color-text-strong)">Local-First</div>
                            <div className="text-[11px] text-(--color-text-tertiary) uppercase tracking-widest font-bold">Instant Indexing</div>
                        </div>
                        <div className="text-left">
                            <div className="text-2xl font-bold font-mono text-(--color-text-strong)">AES-256</div>
                            <div className="text-[11px] text-(--color-text-tertiary) uppercase tracking-widest font-bold">Encrypted Backup</div>
                        </div>
                        <div className="text-left">
                            <div className="text-2xl font-bold font-mono text-(--color-text-strong)">Real-Time</div>
                            <div className="text-[11px] text-(--color-text-tertiary) uppercase tracking-widest font-bold">Collaborative Editor</div>
                        </div>
                        <div className="text-left">
                            <div className="text-2xl font-bold font-mono text-(--color-text-strong)">Hybrid</div>
                            <div className="text-[11px] text-(--color-text-tertiary) uppercase tracking-widest font-bold">P2P File Transfer</div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="py-16 bg-(--color-bg-subtle) border-b border-(--color-border) transition-colors duration-300">
                <div className="max-w-7xl mx-auto px-6 lg:px-12">
                    <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-(--color-text-tertiary) text-center mb-10 transition-colors duration-300">
                        Powered By Modern and Industry Standard Tech
                    </p>
                    <div className="flex flex-wrap justify-center items-center gap-x-16 gap-y-8 transition-all duration-300 rounded-md py-8">
                        <div className="text-xl font-bold tracking-tighter uppercase font-serif text-(--color-text-list) dark:text-(--color-text-strong)">Electron</div>
                        <div className="text-xl font-bold tracking-tighter uppercase font-serif text-(--color-text-list) dark:text-(--color-text-strong)">React</div>
                        <div className="text-xl font-bold tracking-tighter uppercase font-serif text-(--color-text-list) dark:text-(--color-text-strong)">NodeJS</div>
                        <div className="text-xl font-bold tracking-tighter uppercase font-serif text-(--color-text-list) dark:text-(--color-text-strong)">PostgreSQL</div>
                        <div className="text-xl font-bold tracking-tighter uppercase font-serif text-(--color-text-list) dark:text-(--color-text-strong)">WebRTC</div>
                        <div className="text-xl font-bold tracking-tighter uppercase font-serif text-(--color-text-list) dark:text-(--color-text-strong)">Yjs</div>
                    </div>
                </div>
            </section>

            <section className="py-32" id="features">
                <div className="max-w-7xl mx-auto px-6 lg:px-12">
                    <div className="grid lg:grid-cols-3 gap-px bg-(--color-bg-grid) border border-(--color-border-strong) overflow-hidden transition-colors duration-300">
                        <div className="bg-(--color-bg-card) p-12 lg:p-16 flex flex-col gap-6 transition-colors duration-300">
                            <span className="material-symbols-rounded text-accent text-4xl font-light">settings_input_component</span>
                            <h3 className="text-2xl font-bold tracking-tight text-(--color-text-strong)">Hybrid P2P Architecture</h3>
                            <p className="text-(--color-text-muted) leading-relaxed font-light">
                                A powerful combination of centralized coordination and decentralized file transfer. Fetch files directly from peers to optimize bandwidth and speed.
                            </p>
                            <ul className="mt-4 space-y-3 text-sm font-medium text-(--color-text-list) font-mono transition-colors duration-300">
                                <li className="flex items-center gap-2"><span className="w-1 h-1 bg-accent"></span> WebRTC Data Channels</li>
                                <li className="flex items-center gap-2"><span className="w-1 h-1 bg-accent"></span> Centralized Discovery</li>
                            </ul>
                        </div>
                        <div className="bg-(--color-bg-card) p-12 lg:p-16 flex flex-col gap-6 transition-colors duration-300">
                            <span className="material-symbols-rounded text-accent text-4xl font-light">encrypted</span>
                            <h3 className="text-2xl font-bold tracking-tight text-(--color-text-strong)">Secure Collaboration</h3>
                            <p className="text-(--color-text-muted) leading-relaxed font-light">
                                Real-time collaborative editing powered by Yjs and TipTap. Server-side encrypted backups ensure your data is safe and recoverable.
                            </p>
                            <ul className="mt-4 space-y-3 text-sm font-medium text-(--color-text-list) font-mono transition-colors duration-300">
                                <li className="flex items-center gap-2"><span className="w-1 h-1 bg-accent"></span> AES-256-GCM Encryption</li>
                                <li className="flex items-center gap-2"><span className="w-1 h-1 bg-accent"></span> Conflict-free Replication</li>
                            </ul>
                        </div>
                        <div className="bg-(--color-bg-card) p-12 lg:p-16 flex flex-col gap-6 transition-colors duration-300">
                            <span className="material-symbols-rounded text-accent text-4xl font-light">account_balance</span>
                            <h3 className="text-2xl font-bold tracking-tight text-(--color-text-strong)">Group Management</h3>
                            <p className="text-(--color-text-muted) leading-relaxed font-light">
                                Comprehensive role-based access control for groups and projects. Manage members, assign roles, and control visibility with precision.
                            </p>
                            <ul className="mt-4 space-y-3 text-sm font-medium text-(--color-text-list) font-mono transition-colors duration-300">
                                <li className="flex items-center gap-2"><span className="w-1 h-1 bg-accent"></span> Granular Permissions</li>
                                <li className="flex items-center gap-2"><span className="w-1 h-1 bg-accent"></span> Multi-Factor Auth</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* Hardcoded to a dark aesthetic per both of your files */}
            <section className="py-32 bg-slate-950 text-white dark:border-y dark:border-(--color-border)" id="performance">
                <div className="max-w-7xl mx-auto px-6 lg:px-12">
                    <div className="grid lg:grid-cols-2 gap-24 items-center">
                        <div>
                            <h2 className="text-4xl font-light tracking-tight mb-8">System <span className="font-bold">Topology</span></h2>
                            <p className="text-slate-400 text-lg mb-12 font-light leading-relaxed">
                                StudyShare separates the coordination logic from the data transfer. Metadata is managed by the central server, while files are transferred directly between peers.
                            </p>
                            <div className="space-y-8">
                                <div className="flex gap-6">
                                    <div className="flex-none w-12 h-12 flex items-center justify-center border border-slate-800 font-mono text-accent font-bold dark:bg-slate-900">01</div>
                                    <div>
                                        <h4 className="font-bold text-white mb-2">Centralized Coordination (Backend)</h4>
                                        <p className="text-slate-500 text-sm">Manages authentication, groups, permissions, and acts as a tracker for peer discovery.</p>
                                    </div>
                                </div>
                                <div className="flex gap-6">
                                    <div className="flex-none w-12 h-12 flex items-center justify-center border border-slate-800 font-mono text-accent font-bold dark:bg-slate-900">02</div>
                                    <div>
                                        <h4 className="font-bold text-white mb-2">P2P Data Transfer (Peers)</h4>
                                        <p className="text-slate-500 text-sm">Peers connect directly to share files, reducing server load and increasing transfer speeds.</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="relative aspect-square border border-slate-800 bg-slate-900/50 rounded-sm p-12 overflow-hidden">
                            <div
                                className="absolute inset-0 opacity-10"
                                style={{
                                    backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
                                    backgroundSize: '30px 30px',
                                }}
                            />
                            <svg className="w-full h-full relative z-10" viewBox="0 0 400 400">
                                <rect fill="none" height="60" stroke="#0d9488" strokeWidth="1.5" width="60" x="170" y="170"></rect>
                                <text className="text-[10px] font-mono uppercase tracking-widest font-bold" fill="#0d9488" textAnchor="middle" x="200" y="160">Relay Node</text>
                                <path d="M 185 185 L 215 215 M 215 185 L 185 215" stroke="#0d9488" strokeWidth="1"></path>
                                <circle cx="80" cy="80" fill="#1e293b" r="15" stroke="#475569"></circle>
                                <circle cx="320" cy="80" fill="#1e293b" r="15" stroke="#475569"></circle>
                                <circle cx="80" cy="320" fill="#1e293b" r="15" stroke="#475569"></circle>
                                <circle cx="320" cy="320" fill="#1e293b" r="15" stroke="#475569"></circle>
                                <g opacity="0.4" stroke="#0d9488" strokeDasharray="4" strokeWidth="0.5">
                                    <line x1="200" x2="80" y1="200" y2="80"></line>
                                    <line x1="200" x2="320" y1="200" y2="80"></line>
                                    <line x1="200" x2="80" y1="200" y2="320"></line>
                                    <line x1="200" x2="320" y1="200" y2="320"></line>
                                </g>
                                <g opacity="0.8" stroke="#ffffff" strokeWidth="1.5">
                                    <line x1="80" x2="320" y1="80" y2="80"></line>
                                    <line x1="320" x2="320" y1="80" y2="320"></line>
                                    <line x1="320" x2="80" y1="320" y2="320"></line>
                                    <line x1="80" x2="80" y1="320" y2="80"></line>
                                    <line x1="80" x2="320" y1="80" y2="320"></line>
                                </g>
                                <circle cx="200" cy="80" fill="#0d9488" r="3"></circle>
                                <circle cx="320" cy="200" fill="#0d9488" r="3"></circle>
                                <circle cx="200" cy="320" fill="#0d9488" r="3"></circle>
                                <circle cx="80" cy="200" fill="#0d9488" r="3"></circle>
                            </svg>
                            <div className="absolute bottom-6 right-6 px-4 py-2 border border-slate-700 bg-slate-950 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                                FIG 1.0: HYBRID P2P TOPOLOGY
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="py-32 border-t border-(--color-border) bg-(--color-bg) transition-colors duration-300">
                <div className="max-w-4xl mx-auto px-6 text-center">
                    <h2 className="text-4xl font-bold text-(--color-text-strong) mb-6 uppercase tracking-tight transition-colors duration-300">Ready to Collaborate?</h2>
                    <p className="text-xl text-(--color-text-muted) mb-12 font-light transition-colors duration-300">
                        Join your team and start building together with the power of P2P and centralized security.
                    </p>
                    <div className="flex flex-col md:flex-row gap-4 justify-center">
                        <input
                            className="min-w-[320px] px-6 py-4 border border-(--color-border-strong) bg-transparent dark:bg-(--color-bg-muted) text-(--color-text-strong) rounded-sm focus:ring-1 focus:ring-accent focus:border-accent outline-none text-sm font-mono transition-colors duration-300"
                            placeholder="Email Address"
                            type="email"
                        />
                        <button 
                            onClick={() => navigateTo("login")}
                            className="px-10 py-4 bg-accent hover:bg-accent/90 text-white text-[14px] font-bold uppercase tracking-widest rounded-sm transition-all shadow-lg transform"
                        >
                            Get Started
                        </button>
                    </div>
                    <p className="mt-6 text-[11px] text-(--color-text-tertiary) font-bold uppercase tracking-[0.2em] transition-colors duration-300">Single-Sign On (SAML/Okta) Supported</p>
                </div>
            </section>

            <footer className="bg-(--color-bg) border-t border-(--color-border) py-20 transition-colors duration-300">
                <div className="max-w-7xl mx-auto px-6 lg:px-12 grid grid-cols-2 md:grid-cols-4 gap-12 mb-20">
                    <div>
                        <div className="flex items-center gap-2 mb-6">
                            <div className="size-6 bg-(--color-bg-inverted) rounded-sm flex items-center justify-center transition-colors duration-300">
                                <span className="material-symbols-rounded text-[14px] text-(--color-text-inverted)">account_tree</span>
                            </div>
                            <span className="text-xs font-bold uppercase font-mono text-(--color-text-strong) transition-colors duration-300">StudyShare</span>
                        </div>
                        <p className="text-sm text-(--color-text-muted) font-light leading-relaxed transition-colors duration-300">
                            Powering the future of collaborative software development.
                        </p>
                    </div>
                    <div>
                        <h5 className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) mb-6 transition-colors duration-300">Features</h5>
                        <ul className="space-y-4 text-sm text-(--color-text-muted) transition-colors duration-300">
                            <li><a className="hover:text-accent transition-colors" href="#">Collaborative Editor</a></li>
                            <li><a className="hover:text-accent transition-colors" href="#">Hybrid P2P Transfer</a></li>
                            <li><a className="hover:text-accent transition-colors" href="#">Encrypted Backup</a></li>
                            <li><a className="hover:text-accent transition-colors" href="#">Group Management</a></li>
                        </ul>
                    </div>
                    <div>
                        <h5 className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) mb-6 transition-colors duration-300">Organization</h5>
                        <ul className="space-y-4 text-sm text-(--color-text-muted) transition-colors duration-300">
                            <li><a className="hover:text-accent transition-colors" href="#">Courses</a></li>
                            <li><a className="hover:text-accent transition-colors" href="#">Projects</a></li>
                            <li><a className="hover:text-accent transition-colors" href="#">Teams</a></li>
                            <li><a className="hover:text-accent transition-colors" href="#">Deployment</a></li>
                        </ul>
                    </div>
                    <div>
                        <h5 className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) mb-6 transition-colors duration-300">Support</h5>
                        <ul className="space-y-4 text-sm text-(--color-text-muted) transition-colors duration-300">
                            <li><a className="hover:text-accent transition-colors" href="#">Status Network</a></li>
                            <li><a className="hover:text-accent transition-colors" href="#">Open Source</a></li>
                            <li><a className="hover:text-accent transition-colors" href="#">Contact Technical</a></li>
                            <li><a className="hover:text-accent transition-colors" href="#">GitHub</a></li>
                        </ul>
                    </div>
                </div>
                <div className="max-w-7xl mx-auto px-6 lg:px-12 pt-8 border-t border-(--color-border) flex flex-col md:flex-row justify-between items-center gap-6 transition-colors duration-300">
                    <span className="text-[11px] font-medium text-(--color-text-tertiary) font-mono transition-colors duration-300">© 2026 COMPILE & CONQUER</span>
                    <div className="flex gap-8">
                        <a className="text-[11px] font-medium text-(--color-text-tertiary) hover:text-(--color-text-strong) font-mono uppercase transition-colors duration-300" href="#">Privacy_Policy</a>
                        <a className="text-[11px] font-medium text-(--color-text-tertiary) hover:text-(--color-text-strong) font-mono uppercase transition-colors duration-300" href="#">Terms_of_Service</a>
                    </div>
                </div>
            </footer>
        </div>
    );
}