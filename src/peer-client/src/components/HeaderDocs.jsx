import { useState } from 'react';

export default function HeaderDocs() {
    const [searchQuery, setSearchQuery] = useState('');

    return (
        <header className="flex items-center justify-between whitespace-nowrap border-b border-solid border-[var(--color-border-muted)] px-10 py-3">
            <div className="flex items-center gap-8">
                <div className="flex items-center gap-4 text-[var(--color-text)]">
                    <div className="size-4">
                        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path
                                d="M36.7273 44C33.9891 44 31.6043 39.8386 30.3636 33.69C29.123 39.8386 26.7382 44 24 44C21.2618 44 18.877 39.8386 17.6364 33.69C16.3957 39.8386 14.0109 44 11.2727 44C7.25611 44 4 35.0457 4 24C4 12.9543 7.25611 4 11.2727 4C14.0109 4 16.3957 8.16144 17.6364 14.31C18.877 8.16144 21.2618 4 24 4C26.7382 4 29.123 8.16144 30.3636 14.31C31.6043 8.16144 33.9891 4 36.7273 4C40.7439 4 44 12.9543 44 24C44 35.0457 40.7439 44 36.7273 44Z"
                                fill="currentColor"
                            />
                        </svg>
                    </div>
                    <h2 className="text-[var(--color-text)] text-lg font-bold leading-tight tracking-[-0.015em]">StudyHub</h2>
                </div>
                <div className="flex items-center gap-9">
                    <a className="text-[var(--color-text)] text-sm font-medium leading-normal" href="#">
                        Home
                    </a>
                    <a className="text-[var(--color-text)] text-sm font-medium leading-normal" href="#">
                        My Library
                    </a>
                    <a className="text-[var(--color-text)] text-sm font-medium leading-normal" href="#">
                        Community
                    </a>
                    <a className="text-[var(--color-text)] text-sm font-medium leading-normal" href="#">
                        Groups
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
                            'url("https://lh3.googleusercontent.com/aida-public/AB6AXuAzECxitdPqVDVjQJFsEvv087MYygbA0iiofVfypD1dh1nrmlFuippRlTuTj9QgoQhYmskRdpCHGWA_nQYqk7Yq_LEM6GsOnzvuzomQEbHg7sCSedrC3UTi67i43OWwgBb8WK33T12yumVnyqjuRU3uhrFmJnt6xcPMMkJ6ylH5JNtzEvxsgN1VEn888JPave_3_uj8jeKSlLiXVm_qADzEd_DNvOeuyRAz6nWOPwePBjZulzz5YchzmDzwyVbHiBU10UqXmdsW1d8")',
                    }}
                ></div>
            </div>
        </header>
    );
}

