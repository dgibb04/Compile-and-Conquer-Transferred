import { useState } from 'react';

export default function HeaderFiles() {
    const [searchQuery, setSearchQuery] = useState('');

    return (
        <header className="flex items-center justify-between whitespace-nowrap border-b border-solid border-[var(--color-border-muted)] px-10 py-3">
            <div className="flex items-center gap-8">
                <div className="flex items-center gap-4 text-[var(--color-text)]">
                    <div className="size-4">
                        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M6 6H42L36 24L42 42H6L12 24L6 6Z" fill="currentColor" />
                        </svg>
                    </div>
                    <h2 className="text-[var(--color-text)] text-lg font-bold leading-tight tracking-[-0.015em]">ScholarSphere</h2>
                </div>
                <div className="flex items-center gap-9">
                    <a className="text-[var(--color-text)] text-sm font-medium leading-normal" href="#">
                        Home
                    </a>
                    <a className="text-[var(--color-text)] text-sm font-medium leading-normal" href="#">
                        My Files
                    </a>
                    <a className="text-[var(--color-text)] text-sm font-medium leading-normal" href="#">
                        Groups
                    </a>
                    <a className="text-[var(--color-text)] text-sm font-medium leading-normal" href="#">
                        Resources
                    </a>
                </div>
            </div>
            <div className="flex flex-1 justify-end gap-8">
                <label className="flex flex-col min-w-40 h-10! max-w-64">
                    <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                        <div className="text-[var(--color-text-muted)] flex border-none bg-[var(--color-bg-button)] items-center justify-center pl-4 rounded-l-lg border-r-0">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" fill="currentColor" viewBox="0 0 256 256">
                                <path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z" />
                            </svg>
                        </div>
                        <input
                            type="text"
                            placeholder="Search"
                            className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[var(--color-text)] focus:outline-0 focus:ring-0 border-none bg-[var(--color-bg-button)] focus:border-none h-full placeholder:text-[var(--color-text-muted)] px-4 rounded-l-none border-l-0 pl-2 text-base font-normal leading-normal"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </label>
                <button className="flex max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 bg-[var(--color-bg-button)] text-[var(--color-text)] gap-2 text-sm font-bold leading-normal tracking-[0.015em] min-w-0 px-2.5">
                    <div className="text-[var(--color-text)]">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20px" height="20px" fill="currentColor" viewBox="0 0 256 256">
                            <path d="M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z" />
                        </svg>
                    </div>
                </button>
                <div
                    className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-10"
                    style={{
                        backgroundImage:
                            'url("https://lh3.googleusercontent.com/aida-public/AB6AXuCnHIrDAizCYvKtpAJ_mHPBpcmsV8FWThEpSmHYUc8aSlYAe5nm6VuA5iV58uO1AMp8PbDnoFiCbtCvQ07r4CwrQVLOw9dQ1jHwvVTqILJV9gmYqcWuLQrSqHrZiQ88iMfYI_kHMqYGh1k2CHBgR5whf33FE0uAHZxKpJe_wUCaWFnYPclz2BQ3B6scgWGFCGI7ptjou2krB_wK5UptX5EJl98mGLU7TnD21E0oZqDKrDtOr6RJdmuIKafrIY643Y-dNmI_kNEWLpY")',
                    }}
                ></div>
            </div>
        </header>
    );
}

