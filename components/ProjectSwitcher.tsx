"use client";

import { useEffect, useRef, useState } from "react";
import { useProjectStore } from "@/lib/store";

export default function ProjectSwitcher() {
  const projects = useProjectStore((s) => s.projects);
  const currentProjectId = useProjectStore((s) => s.currentProjectId);
  const isSwitching = useProjectStore((s) => s.isSwitching);
  const switchProject = useProjectStore((s) => s.switchProject);
  const createProject = useProjectStore((s) => s.createProject);
  const renameCurrentProject = useProjectStore((s) => s.renameCurrentProject);
  const deleteProject = useProjectStore((s) => s.deleteProject);
  const loadProjectsList = useProjectStore((s) => s.loadProjectsList);

  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const current = projects.find((p) => p.id === currentProjectId);

  useEffect(() => {
    void loadProjectsList();
  }, [loadProjectsList]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleNew = async () => {
    const name = prompt("Project name:", "New Resume");
    if (name === null) return;
    setOpen(false);
    await createProject(name);
  };

  const handleRename = async () => {
    if (!current) return;
    const name = prompt("Rename project:", current.name);
    if (name === null || !name.trim()) return;
    await renameCurrentProject(name.trim());
    setOpen(false);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete project "${name}"? This cannot be undone.`)) return;
    setOpen(false);
    try {
      await deleteProject(id);
    } catch (err) {
      alert(String(err));
    }
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen(!open)}
        disabled={isSwitching}
        className="flex items-center gap-2 px-3 py-1.5 rounded border border-overleaf-border bg-gray-50 hover:bg-gray-100 text-sm font-medium text-gray-800 max-w-[220px] disabled:opacity-60"
      >
        <svg
          className="w-4 h-4 shrink-0 text-gray-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
          />
        </svg>
        <span className="truncate">
          {isSwitching ? "Switching..." : current?.name ?? "Projects"}
        </span>
        <svg
          className="w-4 h-4 shrink-0 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 w-72 bg-white border border-overleaf-border rounded-lg shadow-lg z-50 text-sm">
          <div className="px-3 py-2 border-b border-overleaf-border text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Your projects
          </div>

          <ul className="max-h-56 overflow-y-auto py-1">
            {projects.map((project) => (
              <li key={project.id}>
                <div
                  className={`flex items-center group ${
                    project.id === currentProjectId
                      ? "bg-green-50"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <button
                    className="flex-1 text-left px-3 py-2 truncate"
                    onClick={() => {
                      setOpen(false);
                      void switchProject(project.id);
                    }}
                  >
                    <span
                      className={
                        project.id === currentProjectId
                          ? "font-semibold text-green-900"
                          : "text-gray-700"
                      }
                    >
                      {project.name}
                    </span>
                  </button>
                  {projects.length > 1 && (
                    <button
                      onClick={() => handleDelete(project.id, project.name)}
                      className="opacity-0 group-hover:opacity-100 p-2 text-red-500 hover:bg-red-50 shrink-0"
                      title="Delete project"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <div className="border-t border-overleaf-border py-1">
            <button
              onClick={handleNew}
              className="w-full px-3 py-2 text-left hover:bg-gray-50 text-overleaf-green font-medium"
            >
              + New project
            </button>
            <button
              onClick={handleRename}
              disabled={!current}
              className="w-full px-3 py-2 text-left hover:bg-gray-50 text-gray-700 disabled:opacity-40"
            >
              Rename current project
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
