import {
  createStakeholderSchema,
  stakeholderListQuerySchema,
} from "@/lib/stakeholder/schema";
import {
  createStakeholder,
  listStakeholders,
} from "@/lib/stakeholder/service";
import {
  getActor,
  handleRouteError,
  ok,
  parseJsonBody,
  validationErrorResponse,
} from "./_helpers";

// GET /api/stakeholder?q=&kategori=&type=&page=
export async function GET(request: Request) {
  try {
    const actor = await getActor();
    const params = new URL(request.url).searchParams;

    const parsed = stakeholderListQuerySchema.safeParse({
      q: params.get("q")?.trim() || undefined,
      kategori: params.get("kategori")?.trim() || undefined,
      type: params.get("type")?.trim() || undefined,
      page: params.get("page") ?? undefined,
    });
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    const result = await listStakeholders(actor, parsed.data);
    return ok({
      data: result.items,
      meta: {
        total: result.total,
        page: result.page,
        page_size: result.page_size,
      },
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/stakeholder");
  }
}

// POST /api/stakeholder
export async function POST(request: Request) {
  try {
    const actor = await getActor();
    const input = await parseJsonBody(request, createStakeholderSchema);
    const created = await createStakeholder(actor, input);
    return ok({ data: created }, 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/stakeholder");
  }
}
