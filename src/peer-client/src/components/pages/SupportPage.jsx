export default function SupportPage() {
    return (
        <div
            className="relative flex min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="flex h-full grow flex-col">
                {/* Responsive padding */}
                <div className="flex flex-1 justify-center px-4 sm:px-8 md:px-20 lg:px-40 py-6 sm:py-8">
                    <div className="flex flex-col w-full max-w-[960px]">

                        {/* Header */}
                        <div className="flex flex-wrap justify-between gap-3 p-2 sm:p-4">
                            <p className="text-(--color-text) text-[26px] sm:text-[32px] font-bold leading-tight">
                                Support &amp; Documentation
                            </p>
                        </div>

                        {/* Quick User Guide */}
                        <h3 className="text-(--color-text) text-lg sm:text-xl font-bold leading-tight tracking-[-0.015em] px-2 sm:px-4 pb-2 pt-4">
                            Quick User Guide
                        </h3>
                        <p className="text-(--color-text) text-base font-normal leading-normal pb-3 pt-1 px-2 sm:px-4">
                            Welcome to StudyShare! This guide will help you get started with our platform. You can easily share files, collaborate with peers, and access a wealth
                            of academic resources.
                        </p>

                        {/* FAQ Section */}
                        <h3 className="text-(--color-text) text-lg sm:text-xl font-bold leading-tight tracking-[-0.015em] px-2 sm:px-4 pb-2 pt-4">
                            Frequently Asked Questions
                        </h3>
                        <div className="flex flex-col px-2 sm:px-4 pb-4 gap-3">
                            {[
                                'How do I upload a file?',
                                'How do I join a group?',
                                'What are the community guidelines?',
                            ].map((question, i) => (
                                <details
                                    key={i}
                                    className="flex flex-col rounded-lg border border-(--color-border) bg-(--color-bg) px-[15px] py-[7px] group"
                                >
                                    <summary className="flex cursor-pointer items-center justify-between gap-4 sm:gap-6 py-2">
                                        <p className="text-(--color-text) text-sm sm:text-base font-medium leading-normal">
                                            {question}
                                        </p>
                                        <div className="text-(--color-text) group-open:rotate-180 transition-transform">
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                width="20"
                                                height="20"
                                                fill="currentColor"
                                                viewBox="0 0 256 256"
                                            >
                                                <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
                                            </svg>
                                        </div>
                                    </summary>
                                    <p className="text-(--color-text-muted) text-sm sm:text-base font-normal leading-normal pb-2">
                                        {/* Placeholder answer */}
                                        Coming soon.
                                    </p>
                                </details>
                            ))}
                        </div>

                        {/* Contact Support */}
                        <h3 className="text-(--color-text) text-lg sm:text-xl font-bold leading-tight tracking-[-0.015em] px-2 sm:px-4 pb-2 pt-4">
                            Contact Support
                        </h3>
                        <p className="text-(--color-text) text-base font-normal leading-normal pb-10 sm:pb-12 pt-1 px-2 sm:px-4">
                            Need further assistance? You can reach us via email at{' '}
                            <a
                                href="mailto:support@studyshare.com"
                                className="underline text-(--color-text-muted) hover:text-(--color-text)"
                            >
                                support@studyshare.com
                            </a>.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}