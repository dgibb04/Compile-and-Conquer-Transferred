export default function HeaderMain() {
    return (
        <header className="flex items-center justify-between whitespace-nowrap border-b border-solid border-[var(--color-border-muted)] px-10 py-3">
            <div className="flex items-center gap-4 text-[var(--color-text)]">
                <div className="size-4">
                    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path
                            d="M42.4379 44C42.4379 44 36.0744 33.9038 41.1692 24C46.8624 12.9336 42.2078 4 42.2078 4L7.01134 4C7.01134 4 11.6577 12.932 5.96912 23.9969C0.876273 33.9029 7.27094 44 7.27094 44L42.4379 44Z"
                            fill="currentColor"
                        />
                    </svg>
                </div>
                <h2 className="text-[var(--color-text)] text-lg font-bold leading-tight tracking-[-0.015em]">ScholarShare</h2>
            </div>
            <div className="flex flex-1 justify-end gap-8">
                <div className="flex items-center gap-9">
                    <a className="text-[var(--color-text)] text-sm font-medium leading-normal" href="#">
                        Features
                    </a>
                    <a className="text-[var(--color-text)] text-sm font-medium leading-normal" href="#">
                        Pricing
                    </a>
                    <a className="text-[var(--color-text)] text-sm font-medium leading-normal" href="#">
                        Support
                    </a>
                </div>
                <div className="flex gap-2">
                    <button className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-[var(--color-bg-button-primary)] text-[var(--color-text-on-primary)] text-sm font-bold leading-normal tracking-[0.015em]">
                        <span className="truncate">Download</span>
                    </button>
                    <button className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-[var(--color-bg-button)] text-[var(--color-text)] text-sm font-bold leading-normal tracking-[0.015em]">
                        <span className="truncate">Login</span>
                    </button>
                </div>
            </div>
        </header>
    );
}

