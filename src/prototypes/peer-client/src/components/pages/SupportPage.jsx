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
                        Support & <span className="font-medium">Resources.</span>
                    </h1>
                    <p className="text-xl text-(--color-text-muted) font-light leading-relaxed max-w-2xl transition-colors duration-300">
                        Technical guides, troubleshooting manuals, and community resources for the StudyShare decentralized network.
                    </p>
                </div>
            </section>

            <div className="max-w-4xl mx-auto px-6 lg:px-12 py-16">

                {/* User Guide Section */}
                <div className="mb-20">
                    <h3 className="text-2xl font-bold tracking-tight text-(--color-text-strong) mb-6 flex items-center gap-3">
                        <span className="material-symbols-rounded text-accent">menu_book</span>
                        Quick Start Guide
                    </h3>
                    <div className="bg-(--color-bg-card) border border-(--color-border) p-8 rounded-sm shadow-sm">
                        <p className="text-(--color-text-muted) leading-relaxed font-light mb-6">
                            Welcome to StudyShare! To begin collaborating, you'll need to initialize your local node identity.
                            Our zero-trust architecture requires you to generate a unique RSA-4096 keypair before connecting to the mesh.
                        </p>
                        <div className="grid md:grid-cols-2 gap-6">
                            <a href="#" className="group block p-4 border border-(--color-border) hover:border-accent transition-colors rounded-sm bg-(--color-bg)">
                                <div className="text-sm font-bold uppercase tracking-widest text-(--color-text-strong) mb-2 group-hover:text-accent">01. Setup</div>
                                <div className="text-sm text-(--color-text-muted)">Installing the client and configuring the P2P port forwarding.</div>
                            </a>
                            <a href="#" className="group block p-4 border border-(--color-border) hover:border-accent transition-colors rounded-sm bg-(--color-bg)">
                                <div className="text-sm font-bold uppercase tracking-widest text-(--color-text-strong) mb-2 group-hover:text-accent">02. Groups</div>
                                <div className="text-sm text-(--color-text-muted)">Joining an academic workspace using an invitation token.</div>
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
                            { q: 'How do I upload a file to the mesh?', a: 'Drag and drop files into your workspace. The client will automatically shard the file into 1MB chunks and begin seeding them to available peers.' },
                            { q: 'How do I join a private research group?', a: 'You need a cryptographically signed invitation string from a group admin. Navigate to "Join Group" and paste the token.' },
                            { q: 'Is my data encrypted at rest?', a: 'Yes. All local data is encrypted using AES-256 with keys derived from your master password. Metadata is only visible to peers in your group.' },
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

                {/* Contact Support */}
                <div>
                    <h3 className="text-2xl font-bold tracking-tight text-(--color-text-strong) mb-6 flex items-center gap-3">
                        <span className="material-symbols-rounded text-accent">support_agent</span>
                        Contact Support
                    </h3>
                    <div className="bg-(--color-bg-subtle) border border-(--color-border) p-8 rounded-sm">
                        <p className="text-(--color-text-muted) mb-6 font-light">
                            For critical bugs or security vulnerabilities, please contact our engineering team directly via encrypted email.
                        </p>
                        <a
                            href="mailto:support@studyshare.com"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-(--color-bg-inverted) text-(--color-text-inverted) text-sm font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-inverted-hover) transition-all"
                        >
                            <span className="material-symbols-rounded text-[18px]">mail</span>
                            support@studyshare.com
                        </a>
                    </div>
                </div>

            </div>
        </>
    );
}