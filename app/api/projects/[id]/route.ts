import { NextResponse } from "next/server";
import type { ProjectFile } from "@/lib/types";
import {
  deleteProject,
  loadProjectFiles,
  renameProject,
  saveProjectFiles,
} from "@/lib/projects-server";

type RouteContext = { params: { id: string } };

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { files, meta } = await loadProjectFiles(params.id);
    return NextResponse.json({ files, project: meta });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 404 });
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const body = (await request.json()) as {
      files: Record<string, ProjectFile>;
    };

    if (!body.files) {
      return NextResponse.json({ error: "Missing files" }, { status: 400 });
    }

    const project = await saveProjectFiles(params.id, body.files);
    return NextResponse.json({ success: true, project });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const body = (await request.json()) as { name?: string };
    if (!body.name) {
      return NextResponse.json({ error: "Missing name" }, { status: 400 });
    }
    const project = await renameProject(params.id, body.name);
    return NextResponse.json({ project });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    await deleteProject(params.id);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}
