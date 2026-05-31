import { NextResponse } from "next/server";
import { DEFAULT_PROJECT_ID } from "@/lib/types";
import { loadProjectFiles } from "@/lib/projects-server";
import type { ProjectFile } from "@/lib/types";
import { saveProjectFiles } from "@/lib/projects-server";

/** Legacy route — uses default project or ?id= query param */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") ?? DEFAULT_PROJECT_ID;
    const { files, meta } = await loadProjectFiles(id);
    return NextResponse.json({ files, project: meta, source: "disk" });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") ?? DEFAULT_PROJECT_ID;
    const body = (await request.json()) as {
      files: Record<string, ProjectFile>;
    };

    if (!body.files) {
      return NextResponse.json({ error: "Missing files" }, { status: 400 });
    }

    const project = await saveProjectFiles(id, body.files);
    return NextResponse.json({ success: true, project });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
