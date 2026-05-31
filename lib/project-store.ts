import fs from "fs/promises";
import path from "path";
import type { ProjectFile } from "./types";
import { isTextFile } from "./types";

const TEMPLATE_DIR = path.join(process.cwd(), "template");

export async function loadTemplateFiles(): Promise<Record<string, ProjectFile>> {
  const files: Record<string, ProjectFile> = {};

  async function walk(dir: string, prefix = ""): Promise<void> {
    const entries = await fs.readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const relPath = prefix ? `${prefix}/${entry.name}` : entry.name;
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        await walk(fullPath, relPath);
      } else if (entry.isFile()) {
        if (isTextFile(entry.name)) {
          files[relPath] = {
            content: await fs.readFile(fullPath, "utf8"),
            binary: false,
          };
        } else {
          const buf = await fs.readFile(fullPath);
          files[relPath] = {
            content: buf.toString("base64"),
            binary: true,
          };
        }
      }
    }
  }

  await walk(TEMPLATE_DIR);
  return files;
}

export async function saveProjectToDisk(
  projectDir: string,
  files: Record<string, ProjectFile>
): Promise<void> {
  await fs.mkdir(projectDir, { recursive: true });

  for (const [filename, file] of Object.entries(files)) {
    const filePath = path.join(projectDir, filename);
    await fs.mkdir(path.dirname(filePath), { recursive: true });

    if (file.binary) {
      await fs.writeFile(filePath, Buffer.from(file.content, "base64"));
    } else {
      await fs.writeFile(filePath, file.content, "utf8");
    }
  }
}

export async function loadProjectFromDisk(
  projectDir: string
): Promise<Record<string, ProjectFile>> {
  const files: Record<string, ProjectFile> = {};

  async function walk(dir: string, prefix = ""): Promise<void> {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const relPath = prefix ? `${prefix}/${entry.name}` : entry.name;
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        await walk(fullPath, relPath);
      } else if (entry.isFile()) {
        if (isTextFile(entry.name)) {
          files[relPath] = {
            content: await fs.readFile(fullPath, "utf8"),
            binary: false,
          };
        } else {
          const buf = await fs.readFile(fullPath);
          files[relPath] = {
            content: buf.toString("base64"),
            binary: true,
          };
        }
      }
    }
  }

  await walk(projectDir);
  return files;
}
