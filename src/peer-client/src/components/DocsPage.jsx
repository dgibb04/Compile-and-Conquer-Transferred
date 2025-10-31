import { useState } from 'react';
import Header from './Header';

export default function DocsPage({ onNavClick, currentPage, isLoggedIn }) {
    const [troubleshootingSearch, setTroubleshootingSearch] = useState('');

    return (
        <div
            className="relative flex h-auto min-h-screen w-full flex-col bg-[var(--color-bg)] group/design-root overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="layout-container flex h-full grow flex-col">
                <Header onNavClick={onNavClick} currentPage={currentPage} isLoggedIn={isLoggedIn} />
                <div className="px-40 flex flex-1 justify-center py-5">
                    <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
                        <div className="flex flex-wrap justify-between gap-3 p-4">
                            <p className="text-[var(--color-text)] tracking-light text-[32px] font-bold leading-tight min-w-72">
                                Help &amp; Documentation
                            </p>
                        </div>
                        <h3 className="text-[var(--color-text)] text-lg font-bold leading-tight tracking-[-0.015em] px-4 pb-2 pt-4">Quick User Guide</h3>
                        <p className="text-[var(--color-text)] text-base font-normal leading-normal pb-3 pt-1 px-4">
                            Welcome to StudyHub! This guide will help you get started with our platform. You can easily share files, collaborate with peers, and access a wealth
                            of academic resources. Use the search bar to find specific documents, join groups to connect with classmates, and manage your library to keep your
                            resources organized.
                        </p>
                        <h3 className="text-[var(--color-text)] text-lg font-bold leading-tight tracking-[-0.015em] px-4 pb-2 pt-4">Frequently Asked Questions</h3>
                        <div className="flex flex-col p-4 gap-3">
                            <details className="flex flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-[15px] py-[7px] group">
                                <summary className="flex cursor-pointer items-center justify-between gap-6 py-2">
                                    <p className="text-[var(--color-text)] text-sm font-medium leading-normal">How do I upload a file?</p>
                                    <div className="text-[var(--color-text)] group-open:rotate-180 transition-transform">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="20px" height="20px" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
                                        </svg>
                                    </div>
                                </summary>
                                <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal pb-2"></p>
                            </details>
                            <details className="flex flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-[15px] py-[7px] group">
                                <summary className="flex cursor-pointer items-center justify-between gap-6 py-2">
                                    <p className="text-[var(--color-text)] text-sm font-medium leading-normal">How do I join a group?</p>
                                    <div className="text-[var(--color-text)] group-open:rotate-180 transition-transform">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="20px" height="20px" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
                                        </svg>
                                    </div>
                                </summary>
                                <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal pb-2"></p>
                            </details>
                            <details className="flex flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-[15px] py-[7px] group">
                                <summary className="flex cursor-pointer items-center justify-between gap-6 py-2">
                                    <p className="text-[var(--color-text)] text-sm font-medium leading-normal">What are the community guidelines?</p>
                                    <div className="text-[var(--color-text)] group-open:rotate-180 transition-transform">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="20px" height="20px" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
                                        </svg>
                                    </div>
                                </summary>
                                <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal pb-2"></p>
                            </details>
                        </div>
                        <h3 className="text-[var(--color-text)] text-lg font-bold leading-tight tracking-[-0.015em] px-4 pb-2 pt-4">Troubleshooting</h3>
                        <div className="px-4 py-3">
                            <label className="flex flex-col min-w-40 h-12 w-full">
                                <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                                    <div className="text-[var(--color-text-muted)] flex border-none bg-[var(--color-bg-card)] items-center justify-center pl-4 rounded-l-lg border-r-0">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z" />
                                        </svg>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search for solutions"
                                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[var(--color-text)] focus:outline-0 focus:ring-0 border-none bg-[var(--color-bg-card)] focus:border-none h-full placeholder:text-[var(--color-text-muted)] px-4 rounded-l-none border-l-0 pl-2 text-base font-normal leading-normal"
                                        value={troubleshootingSearch}
                                        onChange={(e) => setTroubleshootingSearch(e.target.value)}
                                    />
                                </div>
                            </label>
                        </div>
                        <p className="text-[var(--color-text)] text-base font-normal leading-normal pb-3 pt-1 px-4">
                            If you're experiencing technical issues, try searching for a solution above. Common problems include file upload errors, group joining issues, and
                            account access problems. If you can't find a solution, please contact our support team.
                        </p>
                        <h3 className="text-[var(--color-text)] text-lg font-bold leading-tight tracking-[-0.015em] px-4 pb-2 pt-4">Contact Support</h3>
                        <p className="text-[var(--color-text)] text-base font-normal leading-normal pb-3 pt-1 px-4">
                            Need further assistance? Our support team is here to help. You can reach us via email at support@studyhub.com or through our in-app chat feature.
                            We aim to respond to all inquiries within 24 hours.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

