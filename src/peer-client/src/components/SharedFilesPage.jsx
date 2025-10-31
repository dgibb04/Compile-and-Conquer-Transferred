import { useState } from 'react';
import Header from './Header';

const sharedFiles = [
    {
        name: 'Research Paper on Quantum Computing',
        sharedBy: 'Dr. Eleanor Vance',
        dateShared: '2024-07-20',
        type: 'Document',
    },
    {
        name: 'Group Project Proposal',
        sharedBy: 'Professor Charles Bennett',
        dateShared: '2024-07-18',
        type: 'Document',
    },
    {
        name: 'Lecture Notes - Advanced Algorithms',
        sharedBy: 'Dr. Eleanor Vance',
        dateShared: '2024-07-15',
        type: 'Document',
    },
    {
        name: 'Data Analysis Report',
        sharedBy: 'Professor Charles Bennett',
        dateShared: '2024-07-12',
        type: 'Spreadsheet',
    },
    {
        name: 'Presentation Slides - Machine Learning',
        sharedBy: 'Dr. Eleanor Vance',
        dateShared: '2024-07-10',
        type: 'Presentation',
    },
];

export default function SharedFilesPage({ onNavClick, currentPage, isLoggedIn }) {
    const [sharedByFilter, setSharedByFilter] = useState('Shared by');
    const [dateFilter, setDateFilter] = useState('Date');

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
                            <div className="flex min-w-72 flex-col gap-3">
                                <p className="text-[var(--color-text)] tracking-light text-[32px] font-bold leading-tight">Shared Files</p>
                                <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal">Files and folders shared with you</p>
                            </div>
                        </div>
                        <div className="flex gap-3 p-3 flex-wrap pr-4">
                            <button
                                onClick={() => setSharedByFilter(sharedByFilter === 'Shared by' ? 'All' : 'Shared by')}
                                className="flex h-8 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-[var(--color-bg-button)] pl-4 pr-2"
                            >
                                <p className="text-[var(--color-text)] text-sm font-medium leading-normal">{sharedByFilter}</p>
                                <div className="text-[var(--color-text)]">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="20px" height="20px" fill="currentColor" viewBox="0 0 256 256">
                                        <path d="M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z" />
                                    </svg>
                                </div>
                            </button>
                            <button
                                onClick={() => setDateFilter(dateFilter === 'Date' ? 'Recent' : 'Date')}
                                className="flex h-8 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-[var(--color-bg-button)] pl-4 pr-2"
                            >
                                <p className="text-[var(--color-text)] text-sm font-medium leading-normal">{dateFilter}</p>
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
                                            <th className="table-a190f311-1b40-42a3-864b-61193afceb24-column-120 px-4 py-3 text-left text-[var(--color-text)] w-[400px] text-sm font-medium leading-normal">
                                                Name
                                            </th>
                                            <th className="table-a190f311-1b40-42a3-864b-61193afceb24-column-240 px-4 py-3 text-left text-[var(--color-text)] w-[400px] text-sm font-medium leading-normal">
                                                Shared By
                                            </th>
                                            <th className="table-a190f311-1b40-42a3-864b-61193afceb24-column-360 px-4 py-3 text-left text-[var(--color-text)] w-[400px] text-sm font-medium leading-normal">
                                                Date Shared
                                            </th>
                                            <th className="table-a190f311-1b40-42a3-864b-61193afceb24-column-480 px-4 py-3 text-left text-[var(--color-text)] w-[400px] text-sm font-medium leading-normal">
                                                Type
                                            </th>
                                            <th className="table-a190f311-1b40-42a3-864b-61193afceb24-column-600 px-4 py-3 text-left w-60 text-[var(--color-text-muted)] text-sm font-medium leading-normal">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sharedFiles.map((file, index) => (
                                            <tr key={index} className="border-t border-t-[#cfdbe7]">
                                                <td className="table-a190f311-1b40-42a3-864b-61193afceb24-column-120 h-[72px] px-4 py-2 w-[400px] text-[var(--color-text)] text-sm font-normal leading-normal">
                                                    {file.name}
                                                </td>
                                                <td className="table-a190f311-1b40-42a3-864b-61193afceb24-column-240 h-[72px] px-4 py-2 w-[400px] text-[var(--color-text-muted)] text-sm font-normal leading-normal">
                                                    {file.sharedBy}
                                                </td>
                                                <td className="table-a190f311-1b40-42a3-864b-61193afceb24-column-360 h-[72px] px-4 py-2 w-[400px] text-[var(--color-text-muted)] text-sm font-normal leading-normal">
                                                    {file.dateShared}
                                                </td>
                                                <td className="table-a190f311-1b40-42a3-864b-61193afceb24-column-480 h-[72px] px-4 py-2 w-[400px] text-[var(--color-text-muted)] text-sm font-normal leading-normal">
                                                    {file.type}
                                                </td>
                                                <td className="table-a190f311-1b40-42a3-864b-61193afceb24-column-600 h-[72px] px-4 py-2 w-60 text-[var(--color-text-muted)] text-sm font-bold leading-normal tracking-[0.015em]">
                                                    <button
                                                        onClick={() => handleFileAction('Open', file.name)}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        Open
                                                    </button>
                                                    {' | '}
                                                    <button
                                                        onClick={() => handleFileAction('Download', file.name)}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        Download
                                                    </button>
                                                    {' | '}
                                                    <button
                                                        onClick={() => handleFileAction('Add to My Files', file.name)}
                                                        className="hover:underline cursor-pointer"
                                                    >
                                                        Add to My Files
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <style>
                                {`
                                    @container(max-width:120px){.table-a190f311-1b40-42a3-864b-61193afceb24-column-120{display: none;}}
                                    @container(max-width:240px){.table-a190f311-1b40-42a3-864b-61193afceb24-column-240{display: none;}}
                                    @container(max-width:360px){.table-a190f311-1b40-42a3-864b-61193afceb24-column-360{display: none;}}
                                    @container(max-width:480px){.table-a190f311-1b40-42a3-864b-61193afceb24-column-480{display: none;}}
                                    @container(max-width:600px){.table-a190f311-1b40-42a3-864b-61193afceb24-column-600{display: none;}}
                                `}
                            </style>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

