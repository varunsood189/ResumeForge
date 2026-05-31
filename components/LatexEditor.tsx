"use client";

import { useCallback, useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import { useProjectStore } from "@/lib/store";

type LatexEditorProps = {
  onNavigateRef?: React.MutableRefObject<((line: number) => void) | null>;
};

export default function LatexEditor({ onNavigateRef }: LatexEditorProps) {
  const files = useProjectStore((s) => s.files);
  const activeFile = useProjectStore((s) => s.activeFile);
  const updateFileContent = useProjectStore((s) => s.updateFileContent);
  const compileOptions = useProjectStore((s) => s.compileOptions);
  const compile = useProjectStore((s) => s.compile);
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const file = files[activeFile];
  const isEditable = file && !file.binary;

  const handleEditorMount = (ed: editor.IStandaloneCodeEditor) => {
    editorRef.current = ed;
    if (onNavigateRef) {
      onNavigateRef.current = (line: number) => {
        ed.revealLineInCenter(line);
        ed.setPosition({ lineNumber: line, column: 1 });
        ed.focus();
      };
    }
  };

  const handleChange = useCallback(
    (value: string | undefined) => {
      if (!isEditable || value === undefined) return;
      updateFileContent(activeFile, value);

      if (compileOptions.autoCompile) {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
          compile();
        }, 1500);
      }
    },
    [activeFile, compile, compileOptions.autoCompile, isEditable, updateFileContent]
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        compile();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [compile]);

  if (!file) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        No file selected
      </div>
    );
  }

  if (file.binary) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 flex-col gap-2">
        <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p className="text-sm">Binary file: {activeFile}</p>
        <p className="text-xs text-gray-400">Preview not available for binary files</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="px-3 py-1.5 bg-gray-50 border-b border-overleaf-border text-xs text-gray-500 flex items-center justify-between">
        <span>{activeFile}</span>
        <span className="text-gray-400">Ctrl+Enter to compile</span>
      </div>
      <div className="flex-1">
        <Editor
          height="100%"
          language="latex"
          theme="vs"
          value={file.content}
          onChange={handleChange}
          onMount={handleEditorMount}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: "on",
            wordWrap: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            renderWhitespace: "selection",
          }}
        />
      </div>
    </div>
  );
}
