import {
  createProjectArchiveSchema,
  projectArchiveListQuerySchema,
} from "@/lib/project-archive/schema";
import {
  createProjectArchive,
  listProjectArchives,
} from "@/lib/project-archive/service";
import {
  getActor,
  handleRouteError,
  ok,
  parseJsonBody,
  validationErrorResponse,
} from "./_helpers";

// GET /api/project-archives?q=&year=&page=
export async function GET(request: Request) {
  try {
    const actor = await getActor();
    const params = new URL(request.url).searchParams;

    const parsed = projectArchiveListQuerySchema.safeParse({
      q: params.get("q")?.trim() || undefined,
      year: params.get("year") ?? undefined,
      page: params.get("page") ?? undefined,
    });
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    const result = await listProjectArchives(actor, parsed.data);
    return ok({
      data: result.items,
      meta: {
        total: result.total,
        page: result.page,
        page_size: result.page_size,
        available_years: result.available_years,
      },
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/project-archives");
  }
}

// POST /api/project-archives
export async function POST(request: Request) {
  try {
    const actor = await getActor();
    const input = await parseJsonBody(request, createProjectArchiveSchema);
    const created = await createProjectArchive(actor, input);
    return ok({ data: created }, 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/project-archives");
  }
}
