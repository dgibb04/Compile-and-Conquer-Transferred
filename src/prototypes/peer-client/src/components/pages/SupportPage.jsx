export default function SupportPage() {
    return (
        <>
            <section className="relative pt-20 pb-16 px-6 lg:px-12 border-b border-(--color-border) overflow-hidden transition-colors duration-300">
                <div
                    className="absolute inset-0 -z-10 transition-opacity duration-300"
                    style={{
                        opacity: 'var(--opacity-hero-grid)',
                        backgroundImage: 'radial-gradient(var(--color-hero-grid) 1px, transparent 1px)',
                        backgroundSize: '40px 40px',
                    }}
                />
                <div className="max-w-4xl mx-auto">
                    <h1 className="text-5xl md:text-6xl font-light tracking-tighter text-(--color-text-strong) leading-[0.9] mb-6 transition-colors duration-300">
                        Support & Resources
                    </h1>
                    <p className="text-xl text-(--color-text-muted) font-light leading-relaxed max-w-2xl transition-colors duration-300">
                        Technical guides, troubleshooting manuals, and community resources for the collaborative environment.
                    </p>
                </div>
            </section>

            <div className="max-w-6xl mx-auto px-6 lg:px-12 py-16">

                {/* User Guide Section */}
                <div className="mb-20">
                    <h3 className="text-2xl font-bold tracking-tight text-(--color-text-strong) mb-6 flex items-center gap-3">
                        <span className="material-symbols-rounded text-accent">menu_book</span>
                        Quick Start Guide
                    </h3>
                    <div className="bg-(--color-bg-card) border border-(--color-border) p-8 rounded-sm shadow-sm">
                        <p className="text-(--color-text-muted) leading-relaxed font-light mb-6">
                            Welcome to StudyShare! To begin collaborating, you'll need to set up your account and shared directory.
                            Our hybrid architecture allows you to share files directly with peers while keeping a secure backup on our servers.
                        </p>
                        <div className="grid md:grid-cols-2 gap-6">
                            <a href="#" className="group block p-4 border border-(--color-border) hover:border-accent transition-colors rounded-sm bg-(--color-bg)">
                                <div className="text-sm font-bold uppercase tracking-widest text-(--color-text-strong) mb-2 group-hover:text-accent">01. Setup</div>
                                <div className="text-sm text-(--color-text-muted)">Creating an account, enabling MFA, and choosing your local project folder.</div>
                            </a>
                            <a href="#" className="group block p-4 border border-(--color-border) hover:border-accent transition-colors rounded-sm bg-(--color-bg)">
                                <div className="text-sm font-bold uppercase tracking-widest text-(--color-text-strong) mb-2 group-hover:text-accent">02. Groups</div>
                                <div className="text-sm text-(--color-text-muted)">Creating or joining a Group to start sharing files and editing documents.</div>
                            </a>
                        </div>
                    </div>
                </div>

                {/* FAQ Section */}
                <div className="mb-20">
                    <h3 className="text-2xl font-bold tracking-tight text-(--color-text-strong) mb-6 flex items-center gap-3">
                        <span className="material-symbols-rounded text-accent">help</span>
                        Frequently Asked Questions
                    </h3>
                    <div className="flex flex-col gap-4">
                        {[
                            { q: 'How does the hybrid file transfer work?', a: 'The system first tries to establish a direct P2P connection with peers who have the file. If that fails or is too slow, you can download the encrypted backup from the server.' },
                            { q: 'Is my data secure on the server?', a: 'Yes. Files uploaded to the server are encrypted using AES-256-GCM before storage. Only users with the correct permissions can retrieve and decrypt them.' },
                            { q: 'Can I edit documents offline?', a: 'Yes. The collaborative editor uses CRDTs (Yjs) to handle offline changes. Your edits will automatically merge with others when you come back online.' },
                        ].map((item, i) => (
                            <details
                                key={i}
                                className="group bg-(--color-bg-card) border border-(--color-border) rounded-sm open:border-accent transition-all duration-300"
                            >
                                <summary className="flex cursor-pointer items-center justify-between gap-4 p-6 select-none">
                                    <p className="text-(--color-text-strong) font-medium text-lg">
                                        {item.q}
                                    </p>
                                    <div className="text-(--color-text-tertiary) group-open:rotate-180 transition-transform duration-300">
                                        <span className="material-symbols-rounded">expand_more</span>
                                    </div>
                                </summary>
                                <div className="px-6 pb-6 pt-0 text-(--color-text-muted) leading-relaxed font-light border-t border-transparent group-open:border-(--color-border) group-open:pt-4 transition-all">
                                    {item.a}
                                </div>
                            </details>
                        ))}
                    </div>
                </div>

                {/* Contact Support 
                <div>
                    <h3 className="text-2xl font-bold tracking-tight text-(--color-text-strong) mb-6 flex items-center gap-3">
                        <span className="material-symbols-rounded text-accent">support_agent</span>
                        Contact Support
                    </h3>
                    <div className="bg-(--color-bg-subtle) border border-(--color-border) p-8 rounded-sm">
                        <p className="text-(--color-text-muted) mb-6 font-light">
                            For technical issues or bug reports, please contact our support team.
                        </p>
                        <a
                            href="mailto:support@compileandconquer.com"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-(--color-bg-inverted) text-(--color-text-inverted) text-sm font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-inverted-hover) transition-all"
                        >
                            <span className="material-symbols-rounded text-[18px]">mail</span>
                            support@compileandconquer.com
                        </a>
                    </div>
                </div>
                */}

            </div>
        </>
    );
}