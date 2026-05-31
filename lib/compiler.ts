import { execFile } from "child_process";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { promisify } from "util";
import { v4 as uuidv4 } from "uuid";
import type { CompileError, CompileOptions, ProjectFile } from "./types";

const execFileAsync = promisify(execFile);

const MAX_FILES = 50;
const MAX_TOTAL_SIZE = 5 * 1024 * 1024;
const COMPILE_TIMEOUT_MS = 120_000;
const DOCKER_IMAGE = process.env.TEXLIVE_IMAGE ?? "resume-texlive:latest";

export function parseLogErrors(log: string): CompileError[] {
  const errors: CompileError[] = [];
  const lines = log.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("!")) {
      const message = line.slice(1).trim();
      let lineNum: number | undefined;

      for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
        const match = lines[j].match(/^l\.(\d+)/);
        if (match) {
          lineNum = parseInt(match[1], 10);
          break;
        }
      }

      errors.push({ line: lineNum, message });
    }
  }

  return errors;
}

function getTotalSize(files: Record<string, ProjectFile>): number {
  return Object.values(files).reduce((sum, f) => {
    const size = f.binary
      ? Buffer.from(f.content, "base64").length
      : Buffer.byteLength(f.content, "utf8");
    return sum + size;
  }, 0);
}

async function writeProjectFiles(
  dir: string,
  files: Record<string, ProjectFile>
): Promise<void> {
  await fs.mkdir(dir, { recursive: true });

  for (const [filename, file] of Object.entries(files)) {
    const filePath = path.join(dir, filename);
    await fs.mkdir(path.dirname(filePath), { recursive: true });

    if (file.binary) {
      await fs.writeFile(filePath, Buffer.from(file.content, "base64"));
    } else {
      await fs.writeFile(filePath, file.content, "utf8");
    }
  }
}

async function dockerAvailable(): Promise<boolean> {
  try {
    await execFileAsync("docker", ["info"], { timeout: 10_000 });
    return true;
  } catch {
    return false;
  }
}

async function runLatexmk(
  workDir: string,
  mainFile: string,
  options: CompileOptions
): Promise<{ stdout: string; stderr: string }> {
  const args = [
    "-pdf",
    "-interaction=nonstopmode",
    `-output-directory=${workDir}`,
    path.join(workDir, mainFile),
  ];

  if (options.mode === "draft") {
    args.unshift("-draftmode");
  }

  if (options.stopOnFirstError) {
    args.unshift("-halt-on-error");
  }

  if (options.fromScratch) {
    args.unshift("-C");
  }

  const useDocker = await dockerAvailable();

  if (useDocker) {
    const projectArgs = args.map((a) => a.replace(workDir, "/project"));
    const dockerArgs = [
      "run",
      "--rm",
      "-v",
      `${workDir}:/project`,
      "-w",
      "/project",
      DOCKER_IMAGE,
      "latexmk",
      ...projectArgs,
    ];

    try {
      const result = await execFileAsync("docker", dockerArgs, {
        timeout: COMPILE_TIMEOUT_MS,
        maxBuffer: 10 * 1024 * 1024,
      });
      return { stdout: result.stdout, stderr: result.stderr };
    } catch (err: unknown) {
      const error = err as { stdout?: string; stderr?: string };
      return {
        stdout: error.stdout ?? "",
        stderr: error.stderr ?? String(err),
      };
    }
  }

  try {
    const result = await execFileAsync("latexmk", args, {
      timeout: COMPILE_TIMEOUT_MS,
      maxBuffer: 10 * 1024 * 1024,
      cwd: workDir,
    });
    return { stdout: result.stdout, stderr: result.stderr };
  } catch (err: unknown) {
    const error = err as { stdout?: string; stderr?: string };
    return {
      stdout: error.stdout ?? "",
      stderr: error.stderr ?? String(err),
    };
  }
}

export async function compileProject(
  mainFile: string,
  files: Record<string, ProjectFile>,
  options: CompileOptions
): Promise<{
  success: boolean;
  pdf?: Buffer;
  log: string;
  errors: CompileError[];
}> {
  if (Object.keys(files).length > MAX_FILES) {
    return {
      success: false,
      log: `Too many files (max ${MAX_FILES})`,
      errors: [{ message: `Too many files (max ${MAX_FILES})` }],
    };
  }

  if (getTotalSize(files) > MAX_TOTAL_SIZE) {
    return {
      success: false,
      log: "Project exceeds maximum size (5 MB)",
      errors: [{ message: "Project exceeds maximum size (5 MB)" }],
    };
  }

  if (!files[mainFile]) {
    return {
      success: false,
      log: `Main file "${mainFile}" not found in project`,
      errors: [{ message: `Main file "${mainFile}" not found` }],
    };
  }

  const workDir = path.join(os.tmpdir(), `compile-${uuidv4()}`);

  try {
    await writeProjectFiles(workDir, files);

    const { stdout, stderr } = await runLatexmk(workDir, mainFile, options);

    const mainBase = mainFile.replace(/\.tex$/, "");
    const logPath = path.join(workDir, `${mainBase}.log`);
    let logContent = "";

    try {
      logContent = await fs.readFile(logPath, "utf8");
    } catch {
      logContent = `${stdout}\n${stderr}`;
    }

    const pdfPath = path.join(workDir, `${mainBase}.pdf`);
    let pdf: Buffer | undefined;
    let success = false;

    try {
      pdf = await fs.readFile(pdfPath);
      success = true;
    } catch {
      success = false;
    }

    const errors = parseLogErrors(logContent);

    return { success, pdf, log: logContent, errors };
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
