export type CompileMode = "normal" | "draft";

export type CompileOptions = {
  autoCompile: boolean;
  mode: CompileMode;
  stopOnFirstError: boolean;
  fromScratch: boolean;
};

export type ProjectFile = {
  content: string;
  binary?: boolean;
};

export type CompileError = {
  line?: number;
  message: string;
};

export type CompileResult = {
  success: boolean;
  pdf?: string;
  log: string;
  errors: CompileError[];
};

export type ProjectMeta = {
  id: string;
  name: string;
  mainFile: string;
  createdAt: number;
  updatedAt: number;
};

export type ProjectsManifest = {
  projects: ProjectMeta[];
};

export const DEFAULT_PROJECT_ID = "default";

export const DEFAULT_COMPILE_OPTIONS: CompileOptions = {
  autoCompile: false,
  mode: "normal",
  stopOnFirstError: true,
  fromScratch: false,
};

/** Committed sample resume; personal `varun.tex` is gitignored. */
export const DEFAULT_MAIN_FILE = "resume.tex";
export const LOCAL_MAIN_FILE = "varun.tex";

export const TEXT_EXTENSIONS = new Set([
  ".tex",
  ".cls",
  ".bib",
  ".cfg",
  ".sty",
  ".bst",
  ".md",
  ".txt",
]);

export function isTextFile(filename: string): boolean {
  const ext = filename.slice(filename.lastIndexOf(".")).toLowerCase();
  return TEXT_EXTENSIONS.has(ext);
}

export function getFileIcon(filename: string): string {
  const ext = filename.slice(filename.lastIndexOf(".")).toLowerCase();
  switch (ext) {
    case ".tex":
      return "TeX";
    case ".cls":
    case ".sty":
      return "Cls";
    case ".bib":
      return "Bib";
    case ".png":
    case ".jpg":
    case ".jpeg":
    case ".gif":
      return "Img";
    default:
      return "File";
  }
}

export function pickMainFile(files: Record<string, ProjectFile>): string {
  if (files[LOCAL_MAIN_FILE]) return LOCAL_MAIN_FILE;
  if (files[DEFAULT_MAIN_FILE]) return DEFAULT_MAIN_FILE;
  const tex = Object.keys(files).find((f) => f.endsWith(".tex"));
  return tex ?? DEFAULT_MAIN_FILE;
}

export function pickActiveFile(
  files: Record<string, ProjectFile>,
  mainFile: string
): string {
  if (files[mainFile]) return mainFile;
  return Object.keys(files)[0] ?? mainFile;
}
