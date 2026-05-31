import { NextResponse } from "next/server";
import { compileProject } from "@/lib/compiler";
import type { CompileOptions, ProjectFile } from "@/lib/types";
import { DEFAULT_COMPILE_OPTIONS } from "@/lib/types";

export const maxDuration = 120;

type CompileRequest = {
  mainFile: string;
  files: Record<string, ProjectFile>;
  options?: Partial<CompileOptions>;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CompileRequest;

    if (!body.mainFile || !body.files) {
      return NextResponse.json(
        { success: false, log: "Missing mainFile or files", errors: [] },
        { status: 400 }
      );
    }

    const options: CompileOptions = {
      ...DEFAULT_COMPILE_OPTIONS,
      ...body.options,
    };

    const result = await compileProject(body.mainFile, body.files, options);

    return NextResponse.json({
      success: result.success,
      pdf: result.pdf?.toString("base64"),
      log: result.log,
      errors: result.errors,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        log: String(err),
        errors: [{ message: String(err) }],
      },
      { status: 500 }
    );
  }
}
