import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import type { ProjectMeta, ProjectsManifest, ProjectFile } from "./types";
import {
  DEFAULT_MAIN_FILE,
  DEFAULT_PROJECT_ID,
  pickMainFile,
} from "./types";
import {
  loadProjectFromDisk,
  loadTemplateFiles,
  saveProjectToDisk,
} from "./project-store";

const PROJECTS_ROOT = path.join(process.cwd(), "data", "projects");
const MANIFEST_PATH = path.join(PROJECTS_ROOT, "manifest.json");

function projectDir(id: string): string {
  return path.join(PROJECTS_ROOT, id);
}

async function readManifest(): Promise<ProjectsManifest> {
  try {
    const raw = await fs.readFile(MANIFEST_PATH, "utf8");
    return JSON.parse(raw) as ProjectsManifest;
  } catch {
    return { projects: [] };
  }
}

async function writeManifest(manifest: ProjectsManifest): Promise<void> {
  await fs.mkdir(PROJECTS_ROOT, { recursive: true });
  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
}

async function ensureManifest(): Promise<ProjectsManifest> {
  let manifest = await readManifest();

  if (manifest.projects.length > 0) {
    return manifest;
  }

  const defaultDir = projectDir(DEFAULT_PROJECT_ID);
  let files = await loadProjectFromDisk(defaultDir);

  if (Object.keys(files).length === 0) {
    files = await loadTemplateFiles();
    await saveProjectToDisk(defaultDir, files);
  }

  const now = Date.now();
  manifest = {
    projects: [
      {
        id: DEFAULT_PROJECT_ID,
        name: "Varun Sood Resume",
        mainFile: pickMainFile(files),
        createdAt: now,
        updatedAt: now,
      },
    ],
  };

  await writeManifest(manifest);
  return manifest;
}

export async function listProjects(): Promise<ProjectMeta[]> {
  const manifest = await ensureManifest();
  return manifest.projects.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProjectMeta(id: string): Promise<ProjectMeta | null> {
  const manifest = await ensureManifest();
  return manifest.projects.find((p) => p.id === id) ?? null;
}

export async function loadProjectFiles(
  id: string
): Promise<{ files: Record<string, ProjectFile>; meta: ProjectMeta }> {
  const manifest = await ensureManifest();
  let meta = manifest.projects.find((p) => p.id === id);

  if (!meta) {
    throw new Error(`Project not found: ${id}`);
  }

  let files = await loadProjectFromDisk(projectDir(id));

  if (Object.keys(files).length === 0) {
    files = await loadTemplateFiles();
    await saveProjectToDisk(projectDir(id), files);
  }

  return { files, meta };
}

export async function saveProjectFiles(
  id: string,
  files: Record<string, ProjectFile>
): Promise<ProjectMeta> {
  const manifest = await ensureManifest();
  const index = manifest.projects.findIndex((p) => p.id === id);

  if (index === -1) {
    throw new Error(`Project not found: ${id}`);
  }

  await saveProjectToDisk(projectDir(id), files);

  const now = Date.now();
  manifest.projects[index] = {
    ...manifest.projects[index],
    mainFile: pickMainFile(files),
    updatedAt: now,
  };

  await writeManifest(manifest);
  return manifest.projects[index];
}

export async function createProject(name: string): Promise<ProjectMeta> {
  const manifest = await ensureManifest();
  const id = `project-${randomUUID().slice(0, 8)}`;
  const files = await loadTemplateFiles();
  const now = Date.now();

  const meta: ProjectMeta = {
    id,
    name: name.trim() || "Untitled Project",
    mainFile: pickMainFile(files),
    createdAt: now,
    updatedAt: now,
  };

  await saveProjectToDisk(projectDir(id), files);
  manifest.projects.push(meta);
  await writeManifest(manifest);

  return meta;
}

export async function renameProject(
  id: string,
  name: string
): Promise<ProjectMeta> {
  const manifest = await ensureManifest();
  const index = manifest.projects.findIndex((p) => p.id === id);

  if (index === -1) {
    throw new Error(`Project not found: ${id}`);
  }

  manifest.projects[index] = {
    ...manifest.projects[index],
    name: name.trim() || manifest.projects[index].name,
    updatedAt: Date.now(),
  };

  await writeManifest(manifest);
  return manifest.projects[index];
}

export async function deleteProject(id: string): Promise<void> {
  const manifest = await ensureManifest();

  if (manifest.projects.length <= 1) {
    throw new Error("Cannot delete the only project");
  }

  const index = manifest.projects.findIndex((p) => p.id === id);
  if (index === -1) {
    throw new Error(`Project not found: ${id}`);
  }

  manifest.projects.splice(index, 1);
  await writeManifest(manifest);

  await fs.rm(projectDir(id), { recursive: true, force: true });
}
