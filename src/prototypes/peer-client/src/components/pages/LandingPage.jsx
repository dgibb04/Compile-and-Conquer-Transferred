import { useState } from "react";
import { useNavigation } from "../../context/NavigationContext";

const FOOTER_CONTENT = {
    // Features
    "Collaborative Editor": {
        title: "Real-Time Collaboration",
        content: "Powered by Yjs (CRDT) and a dedicated signaling server using y-webrtc. The TipTap-based editor provides valid, conflict-free rich text editing with real-time cursor tracking and offline support."
    },
    "Hybrid P2P Transfer": {
        title: "Hybrid P2P Architecture",
        content: "The backend acts as a tracker for peer discovery while files are transferred directly between peers using WebRTC. This hybrid approach enables high-speed, bandwidth-optimized data exchange without routing heavy traffic through the central server."
    },
    "Encrypted Backup": {
        title: "AES-256-GCM Encryption",
        content: "Files backed up to the central server are encrypted at rest using AES-256-GCM standards before being stored as BLOBs in PostgreSQL. Version control tracks history while maintaining complete data privacy."
    },
    "Group Management": {
        title: "Granular Access Control",
        content: "Comprehensive RBAC system supporting Admin, Instructor, TA, and Student roles. Permissions can be fine-tuned at the Group, User, and File levels, including options for password-protected groups."
    },

    // Organization
    "Courses": {
        title: "Course Structure",
        content: "Organize development work hierarchically by Courses and Projects. Instructors can manage class lists, distribute starter code, and oversee student groups efficiently."
    },
    "Projects": {
        title: "Project Workspaces",
        content: "Each project is a managed workspace with its own file index and authorized peer list. The local file watcher (Chokidar) ensures your view is always in sync with your local disk and remote peers."
    },
    "Teams": {
        title: "Team Collaboration",
        content: "Flexible grouping allows for persistent teams across multiple projects. User identity and authentication are secured via Passport with bcrypt hashing and Multi-Factor Authentication support."
    },
    "Deployment": {
        title: "Deployment & Integration",
        content: "The system runs as an Electron desktop app with a React frontend. It integrates deeply with local storage via better-sqlite3 for indexing, offering a seamless 'local-first' development experience."
    },

    // Support
    "Status Network": {
        title: "Network Status",
        content: "The system relies on a central Node.js backend for coordination and a separate lightweight signaling server for the collaborative editor. Status checks ensure connectivity to both the API and WebRTC relays."
    },
    "Contact Technical": {
        title: "Technical Support",
        content: "For technical assistance, please contact the development team. Support covers React frontend issues, Electron runtime errors, and P2P connection troubleshooting."
    },
    "Open Source": {
        title: "Open Source Architecture",
        content: "Compile and Conquer is built on open standards including WebRTC, SQLite, and PostgreSQL. The source code demonstrates modern hybrid P2P patterns."
    },

    // Legal
    "Privacy_Policy": {
        title: "Privacy Policy",
        content: "We prioritize data sovereignty. Your files reside primarily on your local machine. Server backups are encrypted. We only store essential metadata for peer discovery and permission validation."
    },
    "Terms_of_Service": {
        title: "Terms of Service",
        content: "Usage is intended for academic and collaborative development. Users are responsible for the content they share via the P2P network. Unauthorized distribution of copyrighted material is prohibited."
    }
};

function DemoModal({ onClose, onJoin }) {
    const [name, setName] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();
        if (name.trim()) {
            onJoin(name.trim());
        }
    };

    return (
        <div className="fixed inset-0 z-100 flex items-center justify-center px-4">
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />
            <div className="relative bg-(--color-bg-card) border border-(--color-border) p-8 rounded-lg shadow-2xl max-w-sm w-full transform transition-all animate-in fade-in zoom-in-95 duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-(--color-text-muted) hover:text-(--color-text-strong) transition-colors"
                >
                    <span className="material-symbols-rounded">close</span>
                </button>
                <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                    <div>
                        <h3 className="text-xl font-bold text-(--color-text-strong) font-mono uppercase tracking-tight mb-2">Join Live Demo</h3>
                        <p className="text-sm text-(--color-text-muted)">Enter a display name to join the public collaborative session.</p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-tertiary)">Display Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Guest User"
                            className="w-full bg-(--color-bg-subtle) border border-(--color-border) rounded-sm px-4 py-3 text-sm text-(--color-text) focus:outline-none focus:border-accent transition-colors"
                            autoFocus
                        />
                    </div>

                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 hover:text-(--color-text-strong) text-(--color-text-muted) text-xs font-bold uppercase tracking-widest transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!name.trim()}
                            className="px-6 py-2 bg-accent hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-widest rounded-sm shadow-lg transition-all"
                        >
                            Join Session
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function InfoModal({ title, content, onClose }) {
    if (!title) return null;
    return (
        <div className="fixed inset-0 z-100 flex items-center justify-center px-4">
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />
            <div className="relative bg-(--color-bg-card) border border-(--color-border) p-8 rounded-lg shadow-2xl max-w-lg w-full transform transition-all animate-in fade-in zoom-in-95 duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-(--color-text-muted) hover:text-(--color-text-strong) transition-colors"
                >
                    <span className="material-symbols-rounded">close</span>
                </button>
                <div className="flex flex-col gap-4">
                    <h3 className="text-xl font-bold text-(--color-text-strong) font-mono uppercase tracking-tight">{title}</h3>
                    <p className="text-(--color-text-muted) leading-relaxed">{content}</p>
                    <div className="mt-4 flex justify-end">
                        <button
                            onClick={onClose}
                            className="px-6 py-2 bg-(--color-bg-subtle) hover:bg-(--color-bg-hover) text-(--color-text) text-xs font-bold uppercase tracking-widest rounded-sm border border-(--color-border) transition-all"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function LandingPage() {
    const { navigateTo, setEditorSession, currentUser } = useNavigation();
    const [activeModal, setActiveModal] = useState(null);
    const [showDemoModal, setShowDemoModal] = useState(false);

    const handleFooterClick = (e, key) => {
        e.preventDefault();
        if (FOOTER_CONTENT[key]) {
            setActiveModal(key);
        }
    };

    const handleDemoJoin = (name) => {
        const demoSession = {
            room: 'public-demo',
            name: name,
            color: "#" + Math.floor(Math.random() * 16777215).toString(16)
        };
        setEditorSession(demoSession);
        navigateTo("editor");
    };

    const handleDemoClick = () => {
        if (currentUser) {
            const displayName = currentUser.full_name || currentUser.name || currentUser.email || "User";
            handleDemoJoin(displayName);
        } else {
            setShowDemoModal(true);
        }
    };

    return (
        <div className="bg-(--color-bg) text-(--color-text) antialiased font-sans min-h-screen transition-colors duration-300">
            {showDemoModal && <DemoModal onClose={() => setShowDemoModal(false)} onJoin={handleDemoJoin} />}
            {activeModal && (
                <InfoModal
                    title={FOOTER_CONTENT[activeModal].title}
                    content={FOOTER_CONTENT[activeModal].content}
                    onClose={() => setActiveModal(null)}
                />
            )}
            <section className="relative min-h-[90vh] flex flex-col pt-32 md:justify-center md:pt-0 lg:justify-start lg:pt-24 px-6 lg:px-12 border-b border-(--color-border) overflow-hidden transition-colors duration-300">
                <div
                    className="absolute inset-0 -z-10 transition-opacity duration-300"
                    style={{
                        opacity: 'var(--opacity-hero-grid)',
                        backgroundImage: 'radial-gradient(var(--color-hero-grid) 1px, transparent 1px)',
                        backgroundSize: '40px 40px',
                    }}
                />
                <div className="max-w-5xl mx-auto text-center pb-32 md:pb-0 lg:pb-12">
                    <button
                        onClick={handleDemoClick}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-(--color-border-strong) bg-(--color-bg-muted) mb-10 transition-colors duration-300 hover:border-accent hover:bg-(--color-bg-hover) cursor-pointer group"
                    >
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-accent"></span>
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-muted) group-hover:text-(--color-text-strong) transition-colors">
                            Try out the demo here
                        </span>
                    </button>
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
                            <svg className="w-full h-full relative z-10" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
                                <defs>
                                    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                                        <feGaussianBlur stdDeviation="4" result="blur" />
                                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                                    </filter>
                                    <linearGradient id="peer-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor="#1e293b" />
                                        <stop offset="100%" stopColor="#0f172a" />
                                    </linearGradient>
                                    <linearGradient id="server-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor="#0d9488" />
                                        <stop offset="100%" stopColor="#0f766e" />
                                    </linearGradient>
                                </defs>

                                <g stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.5">
                                    <line x1="200" y1="110" x2="80" y2="240" />
                                    <line x1="200" y1="110" x2="160" y2="300" />
                                    <line x1="200" y1="110" x2="240" y2="300" />
                                    <line x1="200" y1="110" x2="320" y2="240" />
                                </g>

                                <g stroke="#0d9488" strokeWidth="1.5" opacity="0.8">
                                    <line x1="80" y1="240" x2="160" y2="300" />
                                    <line x1="160" y1="300" x2="240" y2="300" />
                                    <line x1="240" y1="300" x2="320" y2="240" />
                                    <line x1="80" y1="240" x2="320" y2="240" />
                                    <line x1="80" y1="240" x2="240" y2="300" />
                                    <line x1="160" y1="300" x2="320" y2="240" />
                                </g>

                                <g fill="#2dd4bf" opacity="0.6">
                                    <circle cx="120" cy="270" r="2.5" />
                                    <circle cx="200" cy="300" r="2.5" />
                                    <circle cx="280" cy="270" r="2.5" />
                                    <circle cx="200" cy="240" r="2.5" />
                                </g>

                                <g transform="translate(200, 90)">
                                    <circle cx="0" cy="0" r="35" fill="url(#server-grad)" stroke="#2dd4bf" strokeWidth="1.5" filter="url(#glow)" />
                                    <path d="M-12 -8 h24 v4 h-24 z M-12 0 h24 v4 h-24 z M-12 8 h24 v4 h-24 z" fill="#ffffff" opacity="0.9" />
                                    <text x="0" y="-45" fill="#2dd4bf" fontSize="11" fontFamily="monospace" fontWeight="bold" textAnchor="middle" letterSpacing="1">Centralized Server</text>
                                    <text x="0" y="52" fill="#94a3b8" fontSize="9" fontFamily="monospace" textAnchor="middle">Node.js + DB</text>
                                </g>

                                <g stroke="#2dd4bf" strokeWidth="1" fill="url(#peer-grad)">
                                    <g transform="translate(80, 240)">
                                        <circle cx="0" cy="0" r="22" />
                                        <circle cx="0" cy="0" r="5" fill="#0d9488" stroke="none" />
                                        <text x="-32" y="4" fill="#2dd4bf" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="end" letterSpacing="1">Peer A</text>
                                    </g>
                                    <g transform="translate(160, 300)">
                                        <circle cx="0" cy="0" r="22" />
                                        <circle cx="0" cy="0" r="5" fill="#0d9488" stroke="none" />
                                        <text x="0" y="38" fill="#2dd4bf" fontSize="10" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle" letterSpacing="1">Peer B</text>
                                    </g>
                                    <g transform="translate(240, 300)">
                                        <circle cx="0" cy="0" r="22" />
                                        <circle cx="0" cy="0" r="5" fill="#0d9488" stroke="none" />
                                        <text x="0" y="38" fill="#2dd4bf" fontSize="10" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle" letterSpacing="1">Peer C</text>
                                    </g>
                                    <g transform="translate(320, 240)">
                                        <circle cx="0" cy="0" r="22" />
                                        <circle cx="0" cy="0" r="5" fill="#0d9488" stroke="none" />
                                        <text x="32" y="4" fill="#2dd4bf" fontSize="10" fontFamily="sans-serif" fontWeight="bold" textAnchor="start" letterSpacing="1">Peer D</text>
                                    </g>
                                </g>

                                <g transform="translate(15, 365)">
                                    <line x1="0" y1="0" x2="20" y2="0" stroke="#0d9488" strokeWidth="2" />
                                    <text x="30" y="4" fill="#94a3b8" fontSize="9" fontFamily="monospace" textAnchor="start">WebRTC Data Channel (P2P)</text>

                                    <line x1="0" y1="18" x2="20" y2="18" stroke="#64748b" strokeWidth="1.5" strokeDasharray="3 3" />
                                    <text x="30" y="22" fill="#94a3b8" fontSize="9" fontFamily="monospace" textAnchor="start">Tracker Signaling (WSS)</text>
                                </g>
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
                        {/*
                        <input
                            className="min-w-[320px] px-6 py-4 border border-(--color-border-strong) bg-transparent dark:bg-(--color-bg-muted) text-(--color-text-strong) rounded-sm focus:ring-1 focus:ring-accent focus:border-accent outline-none text-sm font-mono transition-colors duration-300"
                            placeholder="Email Address"
                            type="email"
                        />
                        */}
                        <button
                            onClick={() => navigateTo("register")}
                            className="px-10 py-4 bg-accent hover:bg-accent/90 text-white text-[14px] font-bold uppercase tracking-widest rounded-sm transition-all shadow-lg transform"
                        >
                            Get Started
                        </button>
                    </div>
                    {/*<p className="mt-6 text-[11px] text-(--color-text-tertiary) font-bold uppercase tracking-[0.2em] transition-colors duration-300">Single-Sign On (SAML/Okta) Supported</p>*/}
                </div>
            </section>

            <footer className="bg-(--color-bg) border-t border-(--color-border) py-20 transition-colors duration-300">
                <div className="max-w-7xl mx-auto px-6 lg:px-12 grid grid-cols-2 md:grid-cols-4 gap-12 mb-20">
                    <div>
                        <div className="flex items-center gap-3 cursor-pointer group mb-6" onClick={() => navigateTo("home")}>
                            <div className="flex items-center justify-center size-8 bg-(--color-bg-inverted) group-hover:bg-accent text-(--color-text-inverted) rounded-md transition-all duration-300 shadow-sm group-hover:shadow-md">
                                <span className="material-symbols-rounded text-lg">network_node</span>
                            </div>
                            <span className="text-xl font-medium tracking-tight text-(--color-text-strong) group-hover:text-accent transition-colors duration-300">
                                Study<span className="font-bold">Share</span>
                            </span>
                        </div>
                        <p className="text-sm text-(--color-text-muted) font-light leading-relaxed transition-colors duration-300">
                            Powering the future of collaborative software development.
                        </p>
                    </div>
                    <div>
                        <h5 className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) mb-6 transition-colors duration-300">Features</h5>
                        <ul className="space-y-4 text-sm text-(--color-text-muted) transition-colors duration-300">
                            <li><button onClick={(e) => handleFooterClick(e, "Collaborative Editor")} className="hover:text-accent transition-colors text-left w-full">Collaborative Editor</button></li>
                            <li><button onClick={(e) => handleFooterClick(e, "Hybrid P2P Transfer")} className="hover:text-accent transition-colors text-left w-full">Hybrid P2P Transfer</button></li>
                            <li><button onClick={(e) => handleFooterClick(e, "Encrypted Backup")} className="hover:text-accent transition-colors text-left w-full">Encrypted Backup</button></li>
                            <li><button onClick={(e) => handleFooterClick(e, "Group Management")} className="hover:text-accent transition-colors text-left w-full">Group Management</button></li>
                        </ul>
                    </div>
                    <div>
                        <h5 className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) mb-6 transition-colors duration-300">Organization</h5>
                        <ul className="space-y-4 text-sm text-(--color-text-muted) transition-colors duration-300">
                            <li><button onClick={(e) => handleFooterClick(e, "Courses")} className="hover:text-accent transition-colors text-left w-full">Courses</button></li>
                            <li><button onClick={(e) => handleFooterClick(e, "Projects")} className="hover:text-accent transition-colors text-left w-full">Projects</button></li>
                            <li><button onClick={(e) => handleFooterClick(e, "Teams")} className="hover:text-accent transition-colors text-left w-full">Teams</button></li>
                            <li><button onClick={(e) => handleFooterClick(e, "Deployment")} className="hover:text-accent transition-colors text-left w-full">Deployment</button></li>
                        </ul>
                    </div>
                    <div>
                        <h5 className="text-[11px] font-bold uppercase tracking-widest text-(--color-text-strong) mb-6 transition-colors duration-300">Links</h5>
                        <ul className="space-y-4 text-sm text-(--color-text-muted) transition-colors duration-300">
                            {/*<li><button onClick={(e) => handleFooterClick(e, "Status Network")} className="hover:text-accent transition-colors text-left w-full">Status Network</button></li>
                            <li><button onClick={(e) => handleFooterClick(e, "Open Source")} className="hover:text-accent transition-colors text-left w-full">Open Source</button></li>
                            <li><button onClick={(e) => handleFooterClick(e, "Contact Technical")} className="hover:text-accent transition-colors text-left w-full">Contact Technical</button></li>
                            */}
                            <li><a className="hover:text-accent transition-colors" href="https://github.com/UWO-ECE-Software-Engineering/Compile-and-Conquer" target="_blank" rel="noopener noreferrer">GitHub</a></li>
                        </ul>
                    </div>
                </div>
                <div className="max-w-7xl mx-auto px-6 lg:px-12 pt-8 border-t border-(--color-border) flex flex-col md:flex-row justify-between items-center gap-6 transition-colors duration-300">
                    <span className="text-[11px] font-medium text-(--color-text-tertiary) font-mono transition-colors duration-300">© 2026 COMPILE & CONQUER</span>
                    <div className="flex gap-8">
                        <button onClick={(e) => handleFooterClick(e, "Privacy_Policy")} className="text-[11px] font-medium text-(--color-text-tertiary) hover:text-(--color-text-strong) font-mono uppercase transition-colors duration-300 text-left">Privacy_Policy</button>
                        <button onClick={(e) => handleFooterClick(e, "Terms_of_Service")} className="text-[11px] font-medium text-(--color-text-tertiary) hover:text-(--color-text-strong) font-mono uppercase transition-colors duration-300 text-left">Terms_of_Service</button>
                    </div>
                </div>
            </footer>
        </div>
    );
}