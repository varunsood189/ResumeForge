# LaTeX Resume Compiler

A local web application for authoring LaTeX resumes (split-pane editor + PDF preview, similar in *layout* to many LaTeX tools). Edit source in a syntax-highlighted editor, compile with TeX Live inside Docker, and preview the PDF side-by-side—without uploading your documents to the cloud.

> **License:** This repository is for **education and personal, non-commercial use only** — **not** MIT and **not** for commercial products or paid services. See **[LICENSE](LICENSE)**.

![Stack](https://img.shields.io/badge/Next.js-14-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Docker](https://img.shields.io/badge/Docker-TeX_Live-2496ED)

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Usage](#usage)
- [Project structure](#project-structure)
- [Multiple projects](#multiple-projects)
- [Persistence](#persistence)
- [Compile pipeline](#compile-pipeline)
- [REST API](#rest-api)
- [Configuration](#configuration)
- [Troubleshooting](#troubleshooting)
- [Documentation PDF](#documentation-pdf)
- [License (educational, non-commercial)](#license-educational-non-commercial)
- [Credits & third-party licenses](#credits--third-party-licenses)

---

## Overview

**LaTeX Resume Compiler** (`latex-resume-compiler`) is a full-stack TypeScript application built with **Next.js 14** (App Router). It targets developers and job seekers who want:

- Full control over resume source (`.tex`, `.cls`, `.bib`, images)
- A familiar three-pane workflow (file tree, editor, PDF preview)
- Reproducible PDF builds via **Docker + TeX Live**
- Multiple isolated resume projects on disk

The default template uses the **[AltaCV](https://github.com/liantze/AltaCV)** class (`altacv.cls`) with a sample resume (`varun.tex`). You can replace template files or import an Overleaf export.

---

## Features

| Area | Capabilities |
|------|----------------|
| **Editor** | Monaco Editor with LaTeX highlighting, line numbers, word wrap, find/replace |
| **Layout** | Resizable three-pane UI: file tree, editor, PDF preview |
| **Files** | Multi-file projects (`.tex`, `.cls`, `.bib`, `.cfg`, images); create, upload, rename, delete |
| **Compile** | One-click **Compile**; options for auto-compile, draft mode, error policy, clean rebuild |
| **Preview** | PDF.js viewer with zoom and page navigation |
| **Download** | Export PDF as `Resume_varun_sood.pdf` (configurable in `lib/download-pdf.ts`) |
| **Projects** | Create, switch, rename, and delete multiple resume projects |
| **Storage** | Auto-save to server disk + remember active project in `localStorage` |
| **Outline** | Parse `\cvsection` / `\cvevent` from active `.tex` for quick navigation |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser (React client components)                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│  │ FileTree     │  │ Monaco       │  │ PDF.js + Compile btn │ │
│  │ FileOutline  │  │ LatexEditor  │  │ PdfPreview           │ │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘ │
│         │                 │                      │             │
│         └─────────────────┼──────────────────────┘             │
│                           │ Zustand store (lib/store.ts)        │
└───────────────────────────┼─────────────────────────────────────┘
                            │ fetch()
┌───────────────────────────▼─────────────────────────────────────┐
│  Next.js API routes (Node.js)                                     │
│  /api/projects      — list & create projects                      │
│  /api/projects/[id] — load, save, rename, delete                  │
│  /api/compile       — run latexmk, return PDF + log                 │
└───────────────────────────┬─────────────────────────────────────┘
                            │ docker run resume-texlive:latest
┌───────────────────────────▼─────────────────────────────────────┐
│  TeX Live (Docker) — latexmk -pdf in isolated temp directory     │
└─────────────────────────────────────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────────┐
│  Filesystem: data/projects/<id>/  +  template/  (seed)          │
└─────────────────────────────────────────────────────────────────┘
```

### Tech stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 14, React 18, TypeScript |
| Styling | Tailwind CSS |
| Editor | `@monaco-editor/react` |
| PDF preview | `react-pdf` (PDF.js) |
| Layout | `react-resizable-panels` |
| State | Zustand + `persist` middleware |
| Compilation | `latexmk` in `resume-texlive:latest` Docker image |

---

## Prerequisites

| Requirement | Version / notes |
|-------------|-----------------|
| **Node.js** | 18 or newer |
| **npm** | Comes with Node |
| **Docker** | Required for LaTeX compilation (Engine + CLI) |
| **Disk space** | ~4 GB for first TeX Live image pull |

Optional: local `latexmk` if Docker is unavailable (automatic fallback in `lib/compiler.ts`).

---

## Installation

### 1. Clone and install dependencies

```bash
cd resume_project
npm install
```

### 2. Build the TeX Live Docker image (one-time)

```bash
docker compose build texlive
```

The image is tagged `resume-texlive:latest` and wraps `texlive/texlive` with `latexmk`.

### 3. Start the development server

```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)**.

If static assets 404 after a production build, use a clean dev start:

```bash
npm run dev:clean
```

### 4. Production build (optional)

```bash
npm run build
npm start
```

---

## Usage

### Compile a resume

1. Select a project from the **folder dropdown** in the header.
2. Edit LaTeX in the center pane.
3. Click **Compile** on the PDF panel (or press **`Ctrl+Enter`** / **`Cmd+Enter`**).
4. Use **Download PDF** to save `Resume_varun_sood.pdf`.

### Compile options (dropdown next to Compile)

| Option | Description |
|--------|-------------|
| **Auto compile** | Rebuild 1.5 seconds after each edit |
| **Compile mode** | Normal or Fast [draft] |
| **Error handling** | Stop on first error, or continue despite errors |
| **Recompile from scratch** | Remove auxiliary files before building |

### Set main document

Right-click any `.tex` file in the file tree (or use the **M** marker) to designate the entry point for `latexmk`.

### Import from Overleaf

1. Download your Overleaf project as a ZIP.
2. Extract into `template/` (or create a new project and paste files via upload).
3. Ensure one `.tex` file is set as main.
4. Refresh the app or create a **New project**.

---

## Project structure

```
resume_project/
├── app/
│   ├── layout.tsx              # Root layout
│   ├── page.tsx                # Main editor page
│   ├── globals.css
│   └── api/
│       ├── compile/route.ts    # POST — compile to PDF
│       ├── project/route.ts    # Legacy GET/POST (default project)
│       └── projects/
│           ├── route.ts        # GET list, POST create
│           └── [id]/route.ts   # GET/POST/PATCH/DELETE per project
├── components/
│   ├── EditorLayout.tsx        # Shell + header
│   ├── ProjectSwitcher.tsx     # Multi-project dropdown
│   ├── FileTree.tsx            # Left sidebar file list
│   ├── FileOutline.tsx         # Section outline from .tex
│   ├── LatexEditor.tsx         # Monaco editor
│   ├── PdfPreview.tsx          # PDF + compile toolbar
│   ├── DownloadPdfButton.tsx
│   └── ResizablePanels.tsx
├── lib/
│   ├── store.ts                # Zustand application state
│   ├── compiler.ts             # Docker/latexmk invocation
│   ├── projects-server.ts      # Project manifest & disk I/O
│   ├── project-store.ts        # Template load, file walk
│   ├── download-pdf.ts         # PDF download helper
│   ├── latex-outline.ts        # Parse sections for outline
│   └── types.ts
├── template/                   # Seed AltaCV files for new projects
│   ├── varun.tex
│   ├── altacv.cls
│   ├── sample.bib
│   └── ...
├── data/projects/              # Runtime project storage (gitignored)
│   ├── manifest.json           # Project registry
│   └── <project-id>/           # Per-project LaTeX files
├── docs/
│   ├── PROJECT_DOCUMENTATION.tex
│   └── PROJECT_DOCUMENTATION.pdf   # Generated — see below
├── docker/
│   └── Dockerfile.texlive
├── docker-compose.yml
├── package.json
└── README.md
```

---

## Multiple projects

Projects are managed via the header **folder dropdown**:

| Action | How |
|--------|-----|
| **Switch** | Click a project name |
| **New** | **+ New project** (copies `template/`) |
| **Rename** | **Rename current project** |
| **Delete** | Trash icon on hover (minimum one project required) |

Each project has:

- Unique `id` (e.g. `default`, `project-a1b2c3d4`)
- Display `name`
- `mainFile` (primary `.tex`)
- Files under `data/projects/<id>/`

Manifest: `data/projects/manifest.json`

---

## Persistence

| Layer | What is stored |
|-------|----------------|
| **Server disk** | All project files; auto-save ~1.5s after edits |
| **localStorage** | Active `currentProjectId`, compile options, last save time |
| **Manual save** | Header **Save** button triggers immediate `POST /api/projects/[id]` |

Status indicator in the header: `Saving...` / `Saved HH:MM:SS` / `Save failed` (with Retry).

---

## Compile pipeline

1. Client sends `POST /api/compile` with `mainFile`, `files`, and `options`.
2. Server writes files to `/tmp/compile-<uuid>/`.
3. Server runs `docker run ... resume-texlive:latest latexmk -pdf ...`.
4. Server reads `<main>.pdf` and `.log`, parses errors from log lines starting with `!`.
5. Server returns base64 PDF + log + structured errors; temp dir is deleted.

**Limits:** max 50 files, 5 MB total, 120s timeout.

**Environment:** `TEXLIVE_IMAGE` overrides Docker image name (default `resume-texlive:latest`).

---

## REST API

### Compile

**`POST /api/compile`**

```json
{
  "mainFile": "varun.tex",
  "files": {
    "varun.tex": { "content": "\\documentclass{altacv}...", "binary": false },
    "altacv.cls": { "content": "...", "binary": false }
  },
  "options": {
    "mode": "normal",
    "autoCompile": false,
    "stopOnFirstError": true,
    "fromScratch": false
  }
}
```

**Response:**

```json
{
  "success": true,
  "pdf": "<base64>",
  "log": "...",
  "errors": [{ "line": 42, "message": "Undefined control sequence" }]
}
```

### Projects

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/projects` | List all projects |
| `POST` | `/api/projects` | Create `{ "name": "My Resume" }` |
| `GET` | `/api/projects/[id]` | Load files + metadata |
| `POST` | `/api/projects/[id]` | Save `{ "files": { ... } }` |
| `PATCH` | `/api/projects/[id]` | Rename `{ "name": "New Name" }` |
| `DELETE` | `/api/projects/[id]` | Delete project |

---

## Configuration

| File | Purpose |
|------|---------|
| `lib/download-pdf.ts` | `DEFAULT_PDF_DOWNLOAD_NAME` — downloaded PDF filename |
| `docker/Dockerfile.texlive` | TeX Live base image |
| `docker-compose.yml` | `texlive` service definition |
| `next.config.mjs` | Webpack (`canvas` alias for react-pdf) |

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| CSS/JS 404 in dev | Run `npm run dev:clean` (stale `.next` cache) |
| Compile fails immediately | Ensure Docker is running; run `docker compose build texlive` |
| Missing LaTeX package | Add package via `tlmgr install` in `docker/Dockerfile.texlive`, rebuild image |
| Slow first compile | Normal (10–30s); Docker cold start + full LaTeX run |
| Empty editor after refresh | Check `data/projects/`; use project switcher; verify API at `/api/projects` |
| Wrong PDF filename on download | Edit `DEFAULT_PDF_DOWNLOAD_NAME` in `lib/download-pdf.ts` |

---

## Documentation PDF

A detailed printable guide is included in the repository:

- **Source:** [`docs/PROJECT_DOCUMENTATION.tex`](docs/PROJECT_DOCUMENTATION.tex)
- **Output:** [`docs/PROJECT_DOCUMENTATION.pdf`](docs/PROJECT_DOCUMENTATION.pdf)

Build the PDF (requires Docker):

```bash
npm run docs:pdf
```

---

## License (educational, non-commercial)

**This is not an MIT-licensed commercial project.**

| Allowed | Not allowed (without written permission) |
|---------|------------------------------------------|
| Personal resume building on your own machine | Selling the app or SaaS based on this code |
| Classroom / university / bootcamp teaching | Commercial hosting or white-label product |
| Student projects & learning exercises | Using as core of a paid service |

Full terms: **[LICENSE](LICENSE)**

- **Your application code** in this repo → Educational and Non-Commercial Use License (Copyright Varun Sood, 2026).
- **AltaCV template** → [LPPL 1.3c](https://github.com/liantze/AltaCV) (separate from this license).
- **npm dependencies** → their own licenses (many are MIT); listed in `node_modules/`.

For commercial use, contact the copyright holder for a separate agreement.

---

## Credits & third-party licenses

- **This application (your code in the repo):** [LICENSE](LICENSE) — educational & non-commercial only.
- **AltaCV template** ([liantze/AltaCV](https://github.com/liantze/AltaCV)) — LPPL 1.3c.
- **Dependencies** (Next.js, Monaco, react-pdf, etc.) — see each package in `node_modules/` (not relicensed by this project).

---

## Keyboard shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Enter` / `Cmd+Enter` | Compile |
| `Ctrl+F` / `Ctrl+H` | Find / replace (Monaco) |

---

**Author note:** Educational side project for learning full-stack development and LaTeX. Non-commercial. Not affiliated with any cloud LaTeX provider.
