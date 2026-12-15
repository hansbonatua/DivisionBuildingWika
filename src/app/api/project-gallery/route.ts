import {
  createProjectGallerySchema,
  projectGalleryListQuerySchema,
} from "@/lib/project-gallery/schema";
import {
  createProjectGallery,
  listProjectGallery,
} from "@/lib/project-gallery/service";
import {
  getActor,
  handleRouteError,
  ok,
  parseJsonBody,
  validationErrorResponse,
} from "./_helpers";

// GET /api/project-gallery?q=  (no pagination: returns every matching row)
export async function GET(request: Request) {
  try {
    const actor = await getActor();
    const params = new URL(request.url).searchParams;

    const parsed = projectGalleryListQuerySchema.safeParse({
      q: params.get("q")?.trim() || undefined,
    });
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    const items = await listProjectGallery(actor, parsed.data);
    return ok({ data: items });
  } catch (error) {
    return handleRouteError(error, "GET /api/project-gallery");
  }
}

// POST /api/project-gallery
export async function POST(request: Request) {
  try {
    const actor = await getActor();
    const input = await parseJsonBody(request, createProjectGallerySchema);
    const created = await createProjectGallery(actor, input);
    return ok({ data: created }, 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/project-gallery");
  }
}
