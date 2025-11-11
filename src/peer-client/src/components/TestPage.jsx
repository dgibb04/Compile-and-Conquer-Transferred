export default function TestPage() {
    return (
        <div
            className="relative flex h-auto min-h-screen w-full flex-col bg-slate-50 group/design-root overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="layout-container flex h-full grow flex-col">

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
