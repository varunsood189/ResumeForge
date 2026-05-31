"use client";

import { useState, useRef, useEffect } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/esm/Page/AnnotationLayer.css";
import "react-pdf/dist/esm/Page/TextLayer.css";
import { useProjectStore } from "@/lib/store";
import DownloadPdfButton from "./DownloadPdfButton";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export default function PdfPreview() {
  const pdfDataUrl = useProjectStore((s) => s.pdfDataUrl);
  const isCompiling = useProjectStore((s) => s.isCompiling);
  const compileErrors = useProjectStore((s) => s.compileErrors);
  const compile = useProjectStore((s) => s.compile);
  const compileOptions = useProjectStore((s) => s.compileOptions);
  const setCompileOptions = useProjectStore((s) => s.setCompileOptions);
  const showLog = useProjectStore((s) => s.showLog);
  const setShowLog = useProjectStore((s) => s.setShowLog);
  const compileLog = useProjectStore((s) => s.compileLog);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPageNumber(1);
  }, [pdfDataUrl]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleRecompileFromScratch = () => {
    setCompileOptions({ fromScratch: true });
    compile().finally(() => setCompileOptions({ fromScratch: false }));
    setMenuOpen(false);
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 relative">
      {/* PDF toolbar with prominent Compile button (Overleaf-style) */}
      <div className="flex items-center gap-2 px-3 py-2 bg-white border-b border-overleaf-border shrink-0">
        <div className="relative flex" ref={menuRef}>
          <button
            onClick={() => compile()}
            disabled={isCompiling}
            className="flex items-center gap-2 px-5 py-2 bg-overleaf-green hover:bg-overleaf-green-hover text-white text-sm font-semibold rounded-l shadow-sm disabled:opacity-60 transition-colors"
          >
            {isCompiling ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Compiling...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Compile
              </>
            )}
          </button>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            disabled={isCompiling}
            className="px-2.5 py-2 bg-overleaf-green hover:bg-overleaf-green-hover text-white rounded-r border-l border-green-700 disabled:opacity-60"
            title="Compile options"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {menuOpen && (
            <div className="absolute top-full left-0 mt-1 w-72 bg-white border border-overleaf-border rounded shadow-lg z-50 text-sm">
              <div className="px-3 py-2 border-b border-overleaf-border font-medium text-gray-700">
                Compile options
              </div>

              <div className="px-3 py-2 flex items-center justify-between hover:bg-gray-50">
                <span>Auto compile</span>
                <div className="flex gap-1">
                  {(["On", "Off"] as const).map((label) => (
                    <button
                      key={label}
                      onClick={() =>
                        setCompileOptions({ autoCompile: label === "On" })
                      }
                      className={`px-2 py-0.5 rounded text-xs ${
                        (label === "On") === compileOptions.autoCompile
                          ? "bg-overleaf-green text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="px-3 py-2 flex items-center justify-between hover:bg-gray-50">
                <span>Compile mode</span>
                <div className="flex gap-1">
                  {(["normal", "draft"] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setCompileOptions({ mode })}
                      className={`px-2 py-0.5 rounded text-xs ${
                        compileOptions.mode === mode
                          ? "bg-overleaf-green text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {mode === "normal" ? "Normal" : "Fast [draft]"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="px-3 py-2 flex items-center justify-between hover:bg-gray-50">
                <span>Error handling</span>
                <div className="flex flex-col gap-1 items-end">
                  <button
                    onClick={() => setCompileOptions({ stopOnFirstError: true })}
                    className={`px-2 py-0.5 rounded text-xs ${
                      compileOptions.stopOnFirstError
                        ? "bg-overleaf-green text-white"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    Stop on first error
                  </button>
                  <button
                    onClick={() => setCompileOptions({ stopOnFirstError: false })}
                    className={`px-2 py-0.5 rounded text-xs ${
                      !compileOptions.stopOnFirstError
                        ? "bg-overleaf-green text-white"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    Try despite errors
                  </button>
                </div>
              </div>

              <div className="border-t border-overleaf-border">
                <button
                  onClick={handleRecompileFromScratch}
                  className="w-full px-3 py-2 text-left hover:bg-gray-50 text-gray-700"
                >
                  Recompile from scratch
                </button>
              </div>
            </div>
          )}
        </div>

        <DownloadPdfButton variant="toolbar" />

        <div className="flex-1" />

        <button
          onClick={() => setShowLog(!showLog)}
          title="View compile log"
          className={`p-1.5 rounded hover:bg-gray-100 ${showLog ? "bg-gray-200" : ""}`}
        >
          <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </button>

        <span className="text-gray-300 mx-1">|</span>

        <button
          onClick={() => setZoom((z) => Math.max(50, z - 10))}
          className="px-2 py-0.5 rounded hover:bg-gray-100 text-gray-600 text-xs"
        >
          −
        </button>
        <span className="text-gray-600 text-xs w-10 text-center">{zoom}%</span>
        <button
          onClick={() => setZoom((z) => Math.min(200, z + 10))}
          className="px-2 py-0.5 rounded hover:bg-gray-100 text-gray-600 text-xs"
        >
          +
        </button>
        <span className="text-gray-300 mx-1">|</span>
        <button
          onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
          disabled={pageNumber <= 1}
          className="px-2 py-0.5 rounded hover:bg-gray-100 text-gray-600 text-xs disabled:opacity-40"
        >
          ‹
        </button>
        <span className="text-gray-600 text-xs">
          {pdfDataUrl ? `${pageNumber} / ${numPages || "?"}` : "— / —"}
        </span>
        <button
          onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
          disabled={pageNumber >= numPages}
          className="px-2 py-0.5 rounded hover:bg-gray-100 text-gray-600 text-xs disabled:opacity-40"
        >
          ›
        </button>
      </div>

      {showLog && (
        <div className="absolute top-14 right-4 w-96 max-h-64 overflow-auto bg-gray-900 text-green-400 text-xs font-mono p-3 rounded shadow-lg z-50">
          <div className="flex justify-between items-center mb-2">
            <span className="text-gray-400">Compile log</span>
            <button onClick={() => setShowLog(false)} className="text-gray-500 hover:text-white">✕</button>
          </div>
          <pre className="whitespace-pre-wrap break-words">
            {compileLog || "No log available"}
          </pre>
        </div>
      )}

      <div className="flex-1 overflow-auto relative flex justify-center p-4">
        {isCompiling && (
          <div className="absolute inset-0 bg-white/70 z-10 flex items-center justify-center">
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-3 border-overleaf-green border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-gray-600">Compiling...</span>
            </div>
          </div>
        )}

        {!pdfDataUrl && !isCompiling && (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-4">
            <svg className="w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-sm">Click <strong>Compile</strong> to generate PDF</p>
            <button
              onClick={() => compile()}
              className="px-5 py-2 bg-overleaf-green hover:bg-overleaf-green-hover text-white text-sm font-semibold rounded shadow-sm"
            >
              Compile
            </button>
          </div>
        )}

        {compileErrors.length > 0 && !isCompiling && (
          <div className="absolute top-2 left-2 right-2 z-10 bg-red-50 border border-red-200 rounded px-3 py-2 text-xs text-red-700">
            <strong>Compile errors ({compileErrors.length})</strong>
            <ul className="mt-1 list-disc list-inside">
              {compileErrors.slice(0, 3).map((err, i) => (
                <li key={i}>
                  {err.line ? `Line ${err.line}: ` : ""}
                  {err.message}
                </li>
              ))}
              {compileErrors.length > 3 && (
                <li>...and {compileErrors.length - 3} more (view log)</li>
              )}
            </ul>
          </div>
        )}

        {pdfDataUrl && (
          <>
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
              <DownloadPdfButton variant="primary" />
            </div>
            <Document
              file={pdfDataUrl}
              onLoadSuccess={({ numPages: n }) => setNumPages(n)}
              loading={
                <div className="text-sm text-gray-400">Loading PDF...</div>
              }
              error={
                <div className="text-sm text-red-500">Failed to load PDF</div>
              }
            >
              <Page
                pageNumber={pageNumber}
                scale={zoom / 100}
                className="shadow-lg"
              />
            </Document>
          </>
        )}
      </div>
    </div>
  );
}
