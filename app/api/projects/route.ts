import { NextResponse } from "next/server";
import { createProject, listProjects } from "@/lib/projects-server";

export async function GET() {
  try {
    const projects = await listProjects();
    return NextResponse.json({ projects });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { name?: string };
    const project = await createProject(body.name ?? "New Project");
    return NextResponse.json({ project });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
