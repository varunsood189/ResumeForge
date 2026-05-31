"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  CompileError,
  CompileOptions,
  ProjectFile,
  ProjectMeta,
} from "@/lib/types";
import {
  DEFAULT_COMPILE_OPTIONS,
  DEFAULT_MAIN_FILE,
  DEFAULT_PROJECT_ID,
  isTextFile,
  pickActiveFile,
  pickMainFile,
} from "@/lib/types";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

type ProjectStore = {
  projects: ProjectMeta[];
  currentProjectId: string;
  files: Record<string, ProjectFile>;
  activeFile: string;
  mainFile: string;
  pdfDataUrl: string | null;
  compileLog: string;
  compileErrors: CompileError[];
  isCompiling: boolean;
  isSwitching: boolean;
  showLog: boolean;
  compileOptions: CompileOptions;
  initialized: boolean;
  hasHydrated: boolean;
  saveStatus: SaveStatus;
  lastSavedAt: number | null;

  setFiles: (files: Record<string, ProjectFile>) => void;
  setActiveFile: (file: string) => void;
  setMainFile: (file: string) => void;
  updateFileContent: (filename: string, content: string) => void;
  createFile: (filename: string, content?: string) => void;
  deleteFile: (filename: string) => void;
  renameFile: (oldName: string, newName: string) => void;
  uploadFile: (filename: string, content: string, binary: boolean) => void;
  setCompileOptions: (options: Partial<CompileOptions>) => void;
  setShowLog: (show: boolean) => void;
  setInitialized: (v: boolean) => void;
  setHasHydrated: (v: boolean) => void;

  compile: () => Promise<void>;
  loadProjectsList: () => Promise<void>;
  loadFromServer: (projectId?: string) => Promise<void>;
  saveToServer: () => Promise<void>;
  switchProject: (projectId: string) => Promise<void>;
  createProject: (name: string) => Promise<void>;
  renameCurrentProject: (name: string) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  scheduleSave: () => void;
};

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function triggerSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void useProjectStore.getState().saveToServer();
  }, 1500);
}

function mutateFiles(
  set: (fn: (state: ProjectStore) => Partial<ProjectStore>) => void,
  updater: (files: Record<string, ProjectFile>) => Record<string, ProjectFile>
) {
  set((state) => ({ files: updater(state.files) }));
  triggerSave();
}

function applyLoadedFiles(
  set: (partial: Partial<ProjectStore>) => void,
  files: Record<string, ProjectFile>,
  meta?: ProjectMeta
) {
  const mainFile = meta?.mainFile ?? pickMainFile(files);
  set({
    files,
    mainFile,
    activeFile: pickActiveFile(files, mainFile),
    pdfDataUrl: null,
    compileLog: "",
    compileErrors: [],
    showLog: false,
  });
}

export const useProjectStore = create<ProjectStore>()(
  persist(
    (set, get) => ({
      projects: [],
      currentProjectId: DEFAULT_PROJECT_ID,
      files: {},
      activeFile: DEFAULT_MAIN_FILE,
      mainFile: DEFAULT_MAIN_FILE,
      pdfDataUrl: null,
      compileLog: "",
      compileErrors: [],
      isCompiling: false,
      isSwitching: false,
      showLog: false,
      compileOptions: DEFAULT_COMPILE_OPTIONS,
      initialized: false,
      hasHydrated: false,
      saveStatus: "idle",
      lastSavedAt: null,

      setFiles: (files) => {
        set({ files });
        triggerSave();
      },
      setActiveFile: (file) => set({ activeFile: file }),
      setMainFile: (file) => set({ mainFile: file }),
      setHasHydrated: (v) => set({ hasHydrated: v }),

      updateFileContent: (filename, content) => {
        mutateFiles(set, (files) => ({
          ...files,
          [filename]: { content, binary: false },
        }));
      },

      createFile: (filename, content = "") => {
        const { files } = get();
        if (files[filename]) return;
        set({
          files: { ...files, [filename]: { content, binary: false } },
          activeFile: filename,
        });
        triggerSave();
      },

      deleteFile: (filename) => {
        const { files, activeFile, mainFile } = get();
        const next = { ...files };
        delete next[filename];
        const remaining = Object.keys(next);
        set({
          files: next,
          activeFile:
            activeFile === filename
              ? remaining[0] ?? mainFile
              : activeFile,
          mainFile:
            mainFile === filename
              ? remaining.find((f) => f.endsWith(".tex")) ?? mainFile
              : mainFile,
        });
        triggerSave();
      },

      renameFile: (oldName, newName) => {
        const { files, activeFile, mainFile } = get();
        if (!files[oldName] || files[newName]) return;
        const next = { ...files };
        next[newName] = next[oldName];
        delete next[oldName];
        set({
          files: next,
          activeFile: activeFile === oldName ? newName : activeFile,
          mainFile: mainFile === oldName ? newName : mainFile,
        });
        triggerSave();
      },

      uploadFile: (filename, content, binary) => {
        const { files } = get();
        set({
          files: { ...files, [filename]: { content, binary } },
          activeFile: isTextFile(filename) ? filename : get().activeFile,
        });
        triggerSave();
      },

      setCompileOptions: (options) =>
        set((state) => ({
          compileOptions: { ...state.compileOptions, ...options },
        })),

      setShowLog: (show) => set({ showLog: show }),
      setInitialized: (v) => set({ initialized: v }),

      loadProjectsList: async () => {
        const res = await fetch("/api/projects");
        const data = await res.json();
        if (data.projects) {
          set({ projects: data.projects });
        }
      },

      loadFromServer: async (projectId) => {
        const id = projectId ?? get().currentProjectId;
        try {
          const res = await fetch(`/api/projects/${id}`);
          const data = await res.json();
          if (data.files && Object.keys(data.files).length > 0) {
            applyLoadedFiles(set, data.files, data.project);
            if (data.project) {
              set({ currentProjectId: data.project.id });
            }
          }
        } catch {
          // keep current state
        }
      },

      saveToServer: async () => {
        const { files, currentProjectId } = get();
        if (Object.keys(files).length === 0) return;

        set({ saveStatus: "saving" });
        try {
          const res = await fetch(`/api/projects/${currentProjectId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ files }),
          });
          if (!res.ok) throw new Error("Save failed");
          const data = await res.json();
          set({
            saveStatus: "saved",
            lastSavedAt: Date.now(),
            mainFile: data.project?.mainFile ?? get().mainFile,
          });
          await get().loadProjectsList();
        } catch {
          set({ saveStatus: "error" });
        }
      },

      switchProject: async (projectId) => {
        const { currentProjectId, files } = get();
        if (projectId === currentProjectId) return;

        set({ isSwitching: true });

        try {
          if (Object.keys(files).length > 0) {
            await get().saveToServer();
          }

          set({ currentProjectId: projectId });
          await get().loadFromServer(projectId);
          await get().compile();
        } finally {
          set({ isSwitching: false });
        }
      },

      createProject: async (name) => {
        set({ isSwitching: true });
        try {
          if (Object.keys(get().files).length > 0) {
            await get().saveToServer();
          }

          const res = await fetch("/api/projects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name }),
          });
          const data = await res.json();
          if (!data.project) throw new Error("Create failed");

          await get().loadProjectsList();
          set({ currentProjectId: data.project.id });
          await get().loadFromServer(data.project.id);
          await get().compile();
        } finally {
          set({ isSwitching: false });
        }
      },

      renameCurrentProject: async (name) => {
        const { currentProjectId } = get();
        const res = await fetch(`/api/projects/${currentProjectId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        });
        if (!res.ok) throw new Error("Rename failed");
        await get().loadProjectsList();
      },

      deleteProject: async (projectId) => {
        const { currentProjectId, projects } = get();
        if (projects.length <= 1) return;

        const res = await fetch(`/api/projects/${projectId}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error ?? "Delete failed");
        }

        await get().loadProjectsList();
        const remaining = get().projects;
        if (projectId === currentProjectId && remaining.length > 0) {
          await get().switchProject(remaining[0].id);
        }
      },

      scheduleSave: () => triggerSave(),

      compile: async () => {
        const { files, mainFile, compileOptions } = get();
        set({ isCompiling: true, compileErrors: [] });

        try {
          const res = await fetch("/api/compile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mainFile,
              files,
              options: compileOptions,
            }),
          });

          const data = await res.json();

          set({
            compileLog: data.log ?? "",
            compileErrors: data.errors ?? [],
            showLog: !data.success,
          });

          if (data.success && data.pdf) {
            set({ pdfDataUrl: `data:application/pdf;base64,${data.pdf}` });
          }
        } catch (err) {
          set({
            compileLog: String(err),
            compileErrors: [{ message: String(err) }],
            showLog: true,
          });
        } finally {
          set({ isCompiling: false });
        }
      },
    }),
    {
      name: "latex-resume-project",
      partialize: (state) => ({
        currentProjectId: state.currentProjectId,
        compileOptions: state.compileOptions,
        lastSavedAt: state.lastSavedAt,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
