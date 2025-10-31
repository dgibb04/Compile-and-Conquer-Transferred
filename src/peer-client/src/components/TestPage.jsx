export default function TestPage() {
    return (
        <div
            className="relative flex h-auto min-h-screen w-full flex-col bg-slate-50 group/design-root overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="layout-container flex h-full grow flex-col">
                {/* Header */}
                <header className="flex items-center justify-between whitespace-nowrap border-b border-solid border-b-[#e7edf3] px-10 py-3">
                    <div className="flex items-center gap-8">
                        <div className="flex items-center gap-4 text-[#0d141b]">
                            <div className="size-4">
                                <svg
                                    viewBox="0 0 48 48"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path
                                        fillRule="evenodd"
                                        clipRule="evenodd"
                                        d="M39.475 21.6262C40.358 21.4363 40.6863 21.5589 40.7581 21.5934C40.7876 21.655 40.8547 21.857 40.8082 22.3336C40.7408 23.0255 40.4502 24.0046 39.8572 25.2301C38.6799 27.6631 36.5085 30.6631 33.5858 33.5858C30.6631 36.5085 27.6632 38.6799 25.2301 39.8572C24.0046 40.4502 23.0255 40.7407 22.3336 40.8082C21.8571 40.8547 21.6551 40.7875 21.5934 40.7581C21.5589 40.6863 21.4363 40.358 21.6262 39.475C21.8562 38.4054 22.4689 36.9657 23.5038 35.2817C24.7575 33.2417 26.5497 30.9744 28.7621 28.762C30.9744 26.5497 33.2417 24.7574 35.2817 23.5037C36.9657 22.4689 38.4054 21.8562 39.475 21.6262ZM4.41189 29.2403L18.7597 43.5881C19.8813 44.7097 21.4027 44.9179 22.7217 44.7893C24.0585 44.659 25.5148 44.1631 26.9723 43.4579C29.9052 42.0387 33.2618 39.5667 36.4142 36.4142C39.5667 33.2618 42.0387 29.9052 43.4579 26.9723C44.1631 25.5148 44.659 24.0585 44.7893 22.7217C44.9179 21.4027 44.7097 19.8813 43.5881 18.7597L29.2403 4.41187C27.8527 3.02428 25.8765 3.02573 24.2861 3.36776C22.6081 3.72863 20.7334 4.58419 18.8396 5.74801C16.4978 7.18716 13.9881 9.18353 11.5858 11.5858C9.18354 13.988 7.18717 16.4978 5.74802 18.8396C4.58421 20.7334 3.72865 22.6081 3.36778 24.2861C3.02574 25.8765 3.02429 27.8527 4.41189 29.2403Z"
                                        fill="currentColor"
                                    />
                                </svg>
                            </div>
                            <h2 className="text-[#0d141b] text-lg font-bold leading-tight tracking-[-0.015em]">
                                AcademShare
                            </h2>
                        </div>
                        <div className="flex items-center gap-9">
                            <a
                                className="text-[#0d141b] text-sm font-medium leading-normal"
                                href="#"
                            >
                                My Files
                            </a>
                            <a
                                className="text-[#0d141b] text-sm font-medium leading-normal"
                                href="#"
                            >
                                Shared with Me
                            </a>
                            <a
                                className="text-[#0d141b] text-sm font-medium leading-normal"
                                href="#"
                            >
                                Collaboration Spaces
                            </a>
                        </div>
                    </div>

                    <div className="flex flex-1 justify-end gap-8">
                        <label className="flex flex-col min-w-40 h-10! max-w-64">
                            <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                                <div className="text-[#4c739a] flex border-none bg-[#e7edf3] items-center justify-center pl-4 rounded-l-lg border-r-0">
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="24px"
                                        height="24px"
                                        fill="currentColor"
                                        viewBox="0 0 256 256"
                                    >
                                        <path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z"></path>
                                    </svg>
                                </div>
                                <input
                                    placeholder="Search"
                                    className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0d141b] focus:outline-0 focus:ring-0 border-none bg-[#e7edf3] h-full placeholder:text-[#4c739a] px-4 rounded-l-none pl-2 text-base font-normal leading-normal"
                                />
                            </div>
                        </label>
                        <button className="flex min-w-[84px] h-10 px-4 bg-[#1172d4] text-slate-50 text-sm font-bold leading-normal tracking-[0.015em] rounded-lg">
                            Upload
                        </button>
                        <div
                            className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-10"
                            style={{
                                backgroundImage:
                                    'url("https://lh3.googleusercontent.com/aida-public/AB6AXuBfbZkuyFHc5c69jPjL7qLiYoHUyVdnqvapgEpQFcBsqdvvkPp1gAgR9SgmNNGO_di7yWjPgkl2Q90Nsv03KwxOXOnei2vCAqWsq8ThrhFRBJOXGC3hdWdC1fNjrSVTV-Bhx31e3WLmpaVbnuzpqmCj7IRAiENq5eht5VT40rcIe_7vGsizSoqBDENgZypJjGN9Jfx7-T8tC5BV8Rzg_X2Ktx8kRPBdynTEKBixfcipP1WBJK9M19pDzWWpT78RHnRDqWRLL4xf3Tw")',
                            }}
                        ></div>
                    </div>
                </header>

                {/* Main Content */}
                <div className="px-40 flex flex-1 justify-center py-5">
                    <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
                        {/* Search Bar */}
                        <div className="px-4 py-3">
                            <label className="flex flex-col min-w-40 h-12 w-full">
                                <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                                    <div className="text-[#4c739a] flex border-none bg-[#e7edf3] items-center justify-center pl-4 rounded-l-lg border-r-0">
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="24px"
                                            height="24px"
                                            fill="currentColor"
                                            viewBox="0 0 256 256"
                                        >
                                            <path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z"></path>
                                        </svg>
                                    </div>
                                    <input
                                        placeholder="Search for files, documents, or collaborators"
                                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[#0d141b] focus:outline-0 focus:ring-0 border-none bg-[#e7edf3] h-full placeholder:text-[#4c739a] px-4 rounded-l-none pl-2 text-base font-normal leading-normal"
                                    />
                                </div>
                            </label>
                        </div>

                        {/* Section Title */}
                        <h2 className="text-[#0d141b] text-[22px] font-bold leading-tight tracking-[-0.015em] px-4 pb-3 pt-5">
                            Recent Documents
                        </h2>

                        {/* Document Items */}
                        {[
                            {
                                title: "Research Paper on Quantum Computing",
                                subtitle: "Shared by Dr. Eleanor Vance",
                                button: "View",
                                img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBd47RRzYZjhWzIgnNmDE9A45s6BQ3hfD4dQFQyI62mSHL5OEtwsNhqCmCmYKT24FCG87kqnogJRK8rn05IzjXIhWHONSaO-SxdM9jgyxL7YH2u8by372ZcTrNfMEH0erbEO3wuk774gU4EC7ljgvNumVfvil9NydxIIeBFDl-inNQcu7R4hd2tgJB2-HTBy50z7AQEmFCAz7rv8Z2lR0vDbGszjtR7y4jKeR135umHDjbaMu0yOyJvc_rT8ZAA0dOEpFXKKW2cZpg",
                            },
                            {
                                title: "Collaborative Project: AI Ethics",
                                subtitle: "Collaboration Space",
                                button: "Open",
                                img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBiegRaJOoJYHtJzL_d3-RmSlvbbfQgLr2hL39bTCm-fsR-7YutZ6GSQ0XKWcuIFgE2j9CzsgGruJoD50ZxSDuglo7yWgyvvn8Df6vqFnOUojvoHyNZ04fCPnTt8Rn26WV9PdI2ve9-OHbrknfZ6CO0g4C10sIYfuA5u2MrWYH8dpKZemh3dURVbTnHSm98YNnDzvBwJdiGlcpqbbKw2CWoRSbeu9M1GtYvb8hxhKvk1V8TywiGsq3OJz96WepseQrvKkzNJ4bZcNs",
                            },
                            {
                                title: "Lecture Notes: Advanced Calculus",
                                subtitle: "Accessed 2 days ago",
                                button: "View",
                                img: "https://lh3.googleusercontent.com/aida-public/AB6AXuALHnOMZQA9P0VAkzYA6xJMUHGyd69vKBiuG0DISpS0SXCngy3HWXtkdVCLcKWdnsPUo9LalmS1Hgf1xfKIgrJdCmMDwKsYxejMGlmh7JRefUgyaxX4n1CaShqwbMU2Y1d2rQPirT1LhDkSIQD3Eu06XpCJlcOokrMN7fcsIypWbRKuKs9iYGq7ibivE8MRJrLA1T6P5t_DpfuRkDC_Mim7sKlOVQnz7twsbCz_H9Xylr7NsdIQMqChDZkrLg20N94q1CPEVVZ2X3c",
                            },
                        ].map((doc, i) => (
                            <div key={i} className="p-4">
                                <div className="flex items-stretch justify-between gap-4 rounded-lg">
                                    <div className="flex flex-[2_2_0px] flex-col gap-4">
                                        <div className="flex flex-col gap-1">
                                            <p className="text-[#0d141b] text-base font-bold leading-tight">
                                                {doc.title}
                                            </p>
                                            <p className="text-[#4c739a] text-sm font-normal leading-normal">
                                                {doc.subtitle}
                                            </p>
                                        </div>
                                        <button className="flex min-w-[84px] h-8 px-4 bg-[#e7edf3] text-[#0d141b] text-sm font-medium leading-normal rounded-lg w-fit">
                                            {doc.button}
                                        </button>
                                    </div>
                                    <div
                                        className="w-full bg-center bg-no-repeat aspect-video bg-cover rounded-lg flex-1"
                                        style={{ backgroundImage: `url(${doc.img})` }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
