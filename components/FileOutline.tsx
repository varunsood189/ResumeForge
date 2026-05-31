"use client";

import { useProjectStore } from "@/lib/store";
import { parseLatexOutline } from "@/lib/latex-outline";

type FileOutlineProps = {
  onNavigate?: (line: number) => void;
};

export default function FileOutline({ onNavigate }: FileOutlineProps) {
  const files = useProjectStore((s) => s.files);
  const activeFile = useProjectStore((s) => s.activeFile);

  const file = files[activeFile];
  const outline =
    file && !file.binary ? parseLatexOutline(file.content) : [];

  return (
    <div className="border-t border-overleaf-border bg-overleaf-sidebar flex flex-col max-h-48">
      <div className="px-3 py-2 border-b border-overleaf-border bg-white">
        <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
          File outline
        </span>
      </div>
      <ul className="flex-1 overflow-y-auto py-1">
        {outline.length === 0 ? (
          <li className="px-3 py-2 text-xs text-gray-400 italic">
            No sections found in the current file
          </li>
        ) : (
          outline.map((item, i) => (
            <li key={`${item.line}-${i}`}>
              <button
                className={`w-full text-left px-3 py-1 text-xs hover:bg-gray-200 text-gray-700 truncate ${
                  item.level === "section"
                    ? "font-semibold pl-3"
                    : item.level === "subsection"
                      ? "pl-5"
                      : "pl-7 text-gray-500"
                }`}
                onClick={() => onNavigate?.(item.line)}
              >
                {item.title}
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
