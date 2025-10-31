import { useState } from 'react';
import Header from './Header';

const files = [
    { name: 'Research Paper 1.pdf', type: 'PDF', size: '2.5 MB', lastModified: '2023-11-15' },
    { name: 'Presentation Slides.pptx', type: 'PPTX', size: '5.1 MB', lastModified: '2023-11-10' },
    { name: 'Lecture Notes.docx', type: 'DOCX', size: '1.8 MB', lastModified: '2023-11-05' },
    { name: 'Project Proposal.pdf', type: 'PDF', size: '3.2 MB', lastModified: '2023-10-28' },
    { name: 'Data Analysis Report.xlsx', type: 'XLSX', size: '4.7 MB', lastModified: '2023-10-20' },
    { name: 'Literature Review.pdf', type: 'PDF', size: '2.9 MB', lastModified: '2023-10-12' },
    { name: 'Case Study.docx', type: 'DOCX', size: '1.5 MB', lastModified: '2023-10-04' },
    { name: 'Thesis Outline.pdf', type: 'PDF', size: '2.1 MB', lastModified: '2023-09-25' },
    { name: 'Experiment Results.xlsx', type: 'XLSX', size: '3.8 MB', lastModified: '2023-09-17' },
    { name: 'Final Report.pdf', type: 'PDF', size: '4.5 MB', lastModified: '2023-09-09' },
];

export default function MyFilesPage({ onNavClick, currentPage, isLoggedIn }) {
    const [fileSearch, setFileSearch] = useState('');
    const [sortBy, setSortBy] = useState('Date');
    const [typeFilter, setTypeFilter] = useState('All');
    const [sizeFilter, setSizeFilter] = useState('Any');

    const handleNew = () => {
        console.log('New file');
    };

    const handleFileAction = (action, fileName) => {
        console.log(action, fileName);
    };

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
                            <p className="text-[var(--color-text)] tracking-light text-[32px] font-bold leading-tight min-w-72">My Files</p>
                            <button
                                onClick={handleNew}
                                className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-8 px-4 bg-[var(--color-bg-button)] text-[var(--color-text)] text-sm font-medium leading-normal"
                            >
                                <span className="truncate">New</span>
                            </button>
                        </div>
                        <div className="px-4 py-3">
                            <label className="flex flex-col min-w-40 h-12 w-full">
                                <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                                    <div className="text-[var(--color-text-muted)] flex border-none bg-[var(--color-bg-button)] items-center justify-center pl-4 rounded-l-lg border-r-0">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" fill="currentColor" viewBox="0 0 256 256">
                                            <path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z" />
                                        </svg>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search files"
                                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[var(--color-text)] focus:outline-0 focus:ring-0 border-none bg-[var(--color-bg-button)] focus:border-none h-full placeholder:text-[var(--color-text-muted)] px-4 rounded-l-none border-l-0 pl-2 text-base font-normal leading-normal"
                                        value={fileSearch}
                                        onChange={(e) => setFileSearch(e.target.value)}
                                    />
                                </div>
                            </label>
                        </div>
                        <div className="flex gap-3 p-3 flex-wrap pr-4">
                            <button
                                onClick={() => setSortBy(sortBy === 'Date' ? 'Name' : 'Date')}
                                className="flex h-8 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-[var(--color-bg-button)] pl-4 pr-2"
                            >
                                <p className="text-[var(--color-text)] text-sm font-medium leading-normal">Sort by: {sortBy}</p>
                                <div className="text-[var(--color-text)]">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20px" height="20px" fill="currentColor" viewBox="0 0 256 256">
                                        <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
                                    </svg>
                                </div>
                            </button>
                            <button
                                onClick={() => setTypeFilter(typeFilter === 'All' ? 'PDF' : typeFilter === 'PDF' ? 'DOCX' : 'All')}
                                className="flex h-8 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-[var(--color-bg-button)] pl-4 pr-2"
                            >
                                <p className="text-[var(--color-text)] text-sm font-medium leading-normal">Type: {typeFilter}</p>
                                <div className="text-[var(--color-text)]">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20px" height="20px" fill="currentColor" viewBox="0 0 256 256">
                                        <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
                                    </svg>
                                </div>
                            </button>
                            <button
                                onClick={() => setSizeFilter(sizeFilter === 'Any' ? 'Small' : sizeFilter === 'Small' ? 'Large' : 'Any')}
                                className="flex h-8 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-[var(--color-bg-button)] pl-4 pr-2"
                            >
                                <p className="text-[var(--color-text)] text-sm font-medium leading-normal">Size: {sizeFilter}</p>
                                <div className="text-[var(--color-text)]">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20px" height="20px" fill="currentColor" viewBox="0 0 256 256">
                                        <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
                                    </svg>
                                </div>
                            </button>
                        </div>
                        <div className="px-4 py-3 @container">
                            <div className="flex overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)]">
                                <table className="flex-1">
                                    <thead>
                                        <tr className="bg-[var(--color-bg)]">
                                            <th className="table-e497afd9-c52c-44a4-9854-be249ff55044-column-120 px-4 py-3 text-left text-[var(--color-text)] w-[400px] text-sm font-medium leading-normal">
                                                Name
                                            </th>
                                            <th className="table-e497afd9-c52c-44a4-9854-be249ff55044-column-240 px-4 py-3 text-left text-[var(--color-text)] w-[400px] text-sm font-medium leading-normal">
                                                Type
                                            </th>
                                            <th className="table-e497afd9-c52c-44a4-9854-be249ff55044-column-360 px-4 py-3 text-left text-[var(--color-text)] w-[400px] text-sm font-medium leading-normal">
                                                Size
                                            </th>
                                            <th className="table-e497afd9-c52c-44a4-9854-be249ff55044-column-480 px-4 py-3 text-left text-[var(--color-text)] w-[400px] text-sm font-medium leading-normal">
                                                Last Modified
                                            </th>
                                            <th className="table-e497afd9-c52c-44a4-9854-be249ff55044-column-600 px-4 py-3 text-left w-60 text-[var(--color-text-muted)] text-sm font-medium leading-normal">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {files.map((file, index) => (
                                            <tr key={index} className="border-t border-t-[#cfdbe7]">
                                                <td className="table-e497afd9-c52c-44a4-9854-be249ff55044-column-120 h-[72px] px-4 py-2 w-[400px] text-[var(--color-text)] text-sm font-normal leading-normal">
                                                    {file.name}
                                                </td>
                                                <td className="table-e497afd9-c52c-44a4-9854-be249ff55044-column-240 h-[72px] px-4 py-2 w-[400px] text-[var(--color-text-muted)] text-sm font-normal leading-normal">
                                                    {file.type}
                                                </td>
                                                <td className="table-e497afd9-c52c-44a4-9854-be249ff55044-column-360 h-[72px] px-4 py-2 w-[400px] text-[var(--color-text-muted)] text-sm font-normal leading-normal">
                                                    {file.size}
                                                </td>
                                                <td className="table-e497afd9-c52c-44a4-9854-be249ff55044-column-480 h-[72px] px-4 py-2 w-[400px] text-[var(--color-text-muted)] text-sm font-normal leading-normal">
                                                    {file.lastModified}
                                                </td>
                                                <td className="table-e497afd9-c52c-44a4-9854-be249ff55044-column-600 h-[72px] px-4 py-2 w-60 text-[var(--color-text-muted)] text-sm font-bold leading-normal tracking-[0.015em]">
                                                    <button
                                                        onClick={() => handleFileAction('Edit', file.name)}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        Edit
                                                    </button>
                                                    {' | '}
                                                    <button
                                                        onClick={() => handleFileAction('Delete', file.name)}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        Delete
                                                    </button>
                                                    {' | '}
                                                    <button
                                                        onClick={() => handleFileAction('Share', file.name)}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        Share
                                                    </button>
                                                    {' | '}
                                                    <button
                                                        onClick={() => handleFileAction('Download', file.name)}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        Download
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <style>
                                {`
                                    @container(max-width:120px){.table-e497afd9-c52c-44a4-9854-be249ff55044-column-120{display: none;}}
                                    @container(max-width:240px){.table-e497afd9-c52c-44a4-9854-be249ff55044-column-240{display: none;}}
                                    @container(max-width:360px){.table-e497afd9-c52c-44a4-9854-be249ff55044-column-360{display: none;}}
                                    @container(max-width:480px){.table-e497afd9-c52c-44a4-9854-be249ff55044-column-480{display: none;}}
                                    @container(max-width:600px){.table-e497afd9-c52c-44a4-9854-be249ff55044-column-600{display: none;}}
                                `}
                            </style>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

