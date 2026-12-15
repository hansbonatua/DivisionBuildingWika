import { NextResponse } from "next/server";
import {
  createMasterProjectSchema,
  listMasterProjectQuerySchema,
} from "@/lib/master-project/schema";
import {
  createMasterProject,
  listMasterProjects,
  listMasterProjectYears,
} from "@/lib/master-project/service";
import {
  getActor,
  mapDomainError,
  parseJsonBody,
  validationErrorResponse,
} from "./_helpers";

export async function GET(request: Request) {
  try {
    const auth = await getActor();
    if ("response" in auth) return auth.response;
    const params = new URL(request.url).searchParams;
    const parsed = listMasterProjectQuerySchema.safeParse({
      q: params.get("q")?.trim() || undefined,
      year: params.get("year") ?? undefined,
      status: params.get("status") ?? undefined,
    });
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }
    const items = await listMasterProjects(auth.actor, parsed.data);
    const availableYears = await listMasterProjectYears(auth.actor);
    return NextResponse.json(
      { data: items, meta: { available_years: availableYears } },
      { status: 200 },
    );
  } catch (error) {
    const mapped = mapDomainError(error);
    if (mapped) return mapped;
    console.error("GET /api/master-project failed", error);
    return NextResponse.json(
      { error: { message: "Internal server error" } },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getActor();
    if ("response" in auth) return auth.response;
    const parsedBody = await parseJsonBody(request);
    if ("response" in parsedBody) return parsedBody.response;
    const parsed = createMasterProjectSchema.safeParse(parsedBody.body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            message: "Validasi gagal",
            details: parsed.error.flatten().fieldErrors,
          },
        },
        { status: 400 },
      );
    }
    try {
      const created = await createMasterProject(auth.actor, parsed.data);
      return NextResponse.json({ data: created }, { status: 201 });
    } catch (error) {
      const mapped = mapDomainError(error);
      if (mapped) return mapped;
      throw error;
    }
  } catch (error) {
    console.error("POST /api/master-project failed", error);
    return NextResponse.json(
      { error: { message: "Internal server error" } },
      { status: 500 },
    );
  }
}
