"use client";

import { useRef } from "react";
import { useProjectStore } from "@/lib/store";
import { getFileIcon } from "@/lib/types";

export default function FileTree() {
  const files = useProjectStore((s) => s.files);
  const activeFile = useProjectStore((s) => s.activeFile);
  const mainFile = useProjectStore((s) => s.mainFile);
  const setActiveFile = useProjectStore((s) => s.setActiveFile);
  const setMainFile = useProjectStore((s) => s.setMainFile);
  const createFile = useProjectStore((s) => s.createFile);
  const deleteFile = useProjectStore((s) => s.deleteFile);
  const renameFile = useProjectStore((s) => s.renameFile);
  const uploadFile = useProjectStore((s) => s.uploadFile);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sortedFiles = Object.keys(files).sort();

  const handleNewFile = () => {
    const name = prompt("New file name (e.g. chapter.tex):");
    if (name && !files[name]) {
      createFile(name, "");
    }
  };

  const handleRename = (filename: string) => {
    const newName = prompt("Rename to:", filename);
    if (newName && newName !== filename) {
      renameFile(filename, newName);
    }
  };

  const handleDelete = (filename: string) => {
    if (confirm(`Delete "${filename}"?`)) {
      deleteFile(filename);
    }
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploaded = e.target.files;
    if (!uploaded) return;

    Array.from(uploaded).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const isBinary = !file.name.match(/\.(tex|cls|bib|cfg|sty|md|txt)$/i);
        if (isBinary) {
          const base64 = result.split(",")[1] ?? result;
          uploadFile(file.name, base64, true);
        } else {
          uploadFile(file.name, result, false);
        }
      };
      if (file.name.match(/\.(tex|cls|bib|cfg|sty|md|txt)$/i)) {
        reader.readAsText(file);
      } else {
        reader.readAsDataURL(file);
      }
    });

    e.target.value = "";
  };

  const handleContextMenu = (
    e: React.MouseEvent,
    filename: string
  ) => {
    e.preventDefault();
    if (filename.endsWith(".tex")) {
      setMainFile(filename);
    }
  };

  return (
    <div className="flex flex-col h-full bg-overleaf-sidebar border-r border-overleaf-border">
      <div className="flex items-center justify-between px-3 py-2 border-b border-overleaf-border bg-white">
        <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
          File tree
        </span>
        <div className="flex gap-1">
          <button
            onClick={handleNewFile}
            title="New file"
            className="p-1 rounded hover:bg-gray-200 text-gray-600"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Upload file"
            className="p-1 rounded hover:bg-gray-200 text-gray-600"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={handleUpload}
          />
        </div>
      </div>

      <ul className="flex-1 overflow-y-auto py-1">
        {sortedFiles.map((filename) => (
          <li key={filename}>
            <div
              className={`group flex items-center gap-2 px-3 py-1.5 cursor-pointer text-sm ${
                activeFile === filename
                  ? "bg-green-100 text-green-900 font-medium"
                  : "hover:bg-gray-200 text-gray-700"
              }`}
              onClick={() => setActiveFile(filename)}
              onContextMenu={(e) => handleContextMenu(e, filename)}
              title={
                mainFile === filename
                  ? "Main document (right-click another .tex to set as main)"
                  : filename.endsWith(".tex")
                    ? "Right-click to set as main document"
                    : filename
              }
            >
              <span className="text-[10px] font-mono text-gray-400 w-6 shrink-0">
                {getFileIcon(filename)}
              </span>
              <span className="truncate flex-1">{filename}</span>
              {mainFile === filename && (
                <span className="text-[10px] text-overleaf-green font-bold">M</span>
              )}
              <div className="hidden group-hover:flex gap-0.5 shrink-0">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRename(filename);
                  }}
                  className="p-0.5 rounded hover:bg-gray-300 text-gray-500"
                  title="Rename"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(filename);
                  }}
                  className="p-0.5 rounded hover:bg-red-200 text-red-500"
                  title="Delete"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
