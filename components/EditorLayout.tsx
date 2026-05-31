"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useProjectStore } from "@/lib/store";
import FileTree from "./FileTree";
import FileOutline from "./FileOutline";
import DownloadPdfButton from "./DownloadPdfButton";
import ProjectSwitcher from "./ProjectSwitcher";

const ResizablePanels = dynamic(() => import("./ResizablePanels"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center flex-1 text-gray-400 text-sm">
      Loading editor...
    </div>
  ),
});

const LatexEditor = dynamic(() => import("./LatexEditor"), { ssr: false });
const PdfPreview = dynamic(() => import("./PdfPreview"), { ssr: false });

function SaveStatusBadge() {
  const saveStatus = useProjectStore((s) => s.saveStatus);
  const lastSavedAt = useProjectStore((s) => s.lastSavedAt);
  const saveToServer = useProjectStore((s) => s.saveToServer);

  const label =
    saveStatus === "saving"
      ? "Saving..."
      : saveStatus === "saved"
        ? lastSavedAt
          ? `Saved ${new Date(lastSavedAt).toLocaleTimeString()}`
          : "Saved"
        : saveStatus === "error"
          ? "Save failed"
          : null;

  if (!label) return null;

  return (
    <div className="flex items-center gap-2">
      <span
        className={`text-xs ${
          saveStatus === "error" ? "text-red-500" : "text-gray-400"
        }`}
      >
        {label}
      </span>
      {saveStatus === "error" && (
        <button
          onClick={() => saveToServer()}
          className="text-xs text-overleaf-green hover:underline"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export default function EditorLayout() {
  const initialized = useProjectStore((s) => s.initialized);
  const hasHydrated = useProjectStore((s) => s.hasHydrated);
  const setInitialized = useProjectStore((s) => s.setInitialized);
  const loadFromServer = useProjectStore((s) => s.loadFromServer);
  const loadProjectsList = useProjectStore((s) => s.loadProjectsList);
  const saveToServer = useProjectStore((s) => s.saveToServer);
  const compile = useProjectStore((s) => s.compile);
  const currentProjectId = useProjectStore((s) => s.currentProjectId);
  const isSwitching = useProjectStore((s) => s.isSwitching);
  const navigateRef = useRef<((line: number) => void) | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !hasHydrated || initialized) return;

    async function init() {
      await loadProjectsList();
      await loadFromServer(currentProjectId);
      setInitialized(true);
    }

    init();
  }, [
    mounted,
    hasHydrated,
    initialized,
    currentProjectId,
    loadFromServer,
    loadProjectsList,
    setInitialized,
  ]);

  useEffect(() => {
    if (!mounted || !initialized) return;
    if (Object.keys(useProjectStore.getState().files).length > 0) {
      compile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialized, mounted]);

  if (!mounted || !hasHydrated || isSwitching) {
    return (
      <div className="flex items-center justify-center h-screen text-gray-400">
        {isSwitching ? "Switching project..." : "Loading..."}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      <header className="flex items-center justify-between px-4 py-2 bg-white border-b border-overleaf-border shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-semibold text-gray-800 shrink-0">
            Resume Builder
          </h1>
          <ProjectSwitcher />
        </div>
        <div className="flex items-center gap-3">
          <SaveStatusBadge />
          <DownloadPdfButton variant="header" />
          <button
            onClick={() => saveToServer()}
            className="text-xs px-3 py-1 rounded border border-overleaf-border hover:bg-gray-50 text-gray-600"
          >
            Save
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        <ResizablePanels
          left={
            <div className="flex flex-col h-full">
              <div className="flex-1 min-h-0 overflow-hidden">
                <FileTree />
              </div>
              <FileOutline
                onNavigate={(line) => navigateRef.current?.(line)}
              />
            </div>
          }
          center={<LatexEditor onNavigateRef={navigateRef} />}
          right={<PdfPreview />}
        />
      </div>
    </div>
  );
}
