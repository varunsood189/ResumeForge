"use client";

import { useProjectStore } from "@/lib/store";
import {
  downloadPdfFromDataUrl,
  getPdfFilename,
} from "@/lib/download-pdf";

type DownloadPdfButtonProps = {
  variant?: "primary" | "toolbar" | "header";
};

export default function DownloadPdfButton({
  variant = "toolbar",
}: DownloadPdfButtonProps) {
  const pdfDataUrl = useProjectStore((s) => s.pdfDataUrl);
  const isCompiling = useProjectStore((s) => s.isCompiling);

  const disabled = !pdfDataUrl || isCompiling;
  const filename = getPdfFilename();

  const handleDownload = () => {
    if (!pdfDataUrl) return;
    downloadPdfFromDataUrl(pdfDataUrl, filename);
  };

  if (variant === "primary") {
    return (
      <button
        onClick={handleDownload}
        disabled={disabled}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-overleaf-border hover:bg-gray-50 text-gray-800 text-sm font-medium rounded shadow-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <DownloadIcon />
        Download PDF
      </button>
    );
  }

  if (variant === "header") {
    return (
      <button
        onClick={handleDownload}
        disabled={disabled}
        title={disabled ? "Compile first to generate PDF" : `Download ${filename}`}
        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded border border-overleaf-border bg-white hover:bg-gray-50 text-gray-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <DownloadIcon className="w-3.5 h-3.5" />
        Download PDF
      </button>
    );
  }

  return (
    <button
      onClick={handleDownload}
      disabled={disabled}
      title={disabled ? "Compile first to generate PDF" : `Download ${filename}`}
      className="flex items-center gap-1.5 px-3 py-2 rounded border border-overleaf-border bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <DownloadIcon className="w-4 h-4" />
      Download PDF
    </button>
  );
}

function DownloadIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
      />
    </svg>
  );
}
