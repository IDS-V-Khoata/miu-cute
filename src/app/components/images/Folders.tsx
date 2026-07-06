"use client";

import { PiFolders, PiFolder } from "react-icons/pi";

export interface Folder {
    name: string;
    path: string;
}

interface FoldersProps {
    folders: Folder[];
    subFolders: Folder[];
    selectedFolder: Folder | null;
    selectedSubFolder: Folder | null;
    onSelectFolder: (folder: Folder) => void;
    onSelectSubFolder: (folder: Folder) => void;
}

export default function Folders({
    folders,
    subFolders,
    selectedFolder,
    selectedSubFolder,
    onSelectFolder,
    onSelectSubFolder,
}: FoldersProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-gray-300 rounded-md p-4 flex-1 flex flex-col gap-3">
                <span className="font-bold">Root Folders</span>
                {folders.map((folder) => (
                    <div
                        className={`cursor-pointer shadow-lg p-2 rounded-md border flex items-center gap-2 ${selectedFolder?.name === folder.name ? "border-blue-500 bg-blue-50" : "border-gray-200"}`}
                        key={folder.name}
                        onClick={() => onSelectFolder(folder)}
                    >
                        <PiFolders />
                        {folder.name}
                    </div>
                ))}
            </div>
            <div className="border border-gray-300 rounded-md p-4 flex-1 flex flex-col gap-3">
                <span className="font-bold">Sub Folders</span>
                {subFolders.map((folder) => (
                    <div
                        className={`cursor-pointer shadow-lg p-2 rounded-md border flex items-center gap-2 ${selectedSubFolder?.path === folder.path ? "border-blue-500 bg-blue-50" : "border-gray-200"}`}
                        key={folder.path}
                        onClick={() => onSelectSubFolder(folder)}
                    >
                        <PiFolder />
                        {folder.name}
                    </div>
                ))}
                {selectedFolder && subFolders.length === 0 && (
                    <span className="text-sm text-gray-400">Không có sub-folder</span>
                )}
            </div>
        </div>
    )
}