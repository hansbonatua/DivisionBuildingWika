import {
  projectGalleryIdParamSchema,
  updateProjectGallerySchema,
} from "@/lib/project-gallery/schema";
import {
  deleteProjectGallery,
  updateProjectGallery,
} from "@/lib/project-gallery/service";
import {
  getActor,
  handleRouteError,
  invalidIdResponse,
  ok,
  parseJsonBody,
} from "../_helpers";

type RouteContext = { params: Promise<{ id: string }> };

// PATCH /api/project-gallery/[id]
export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!projectGalleryIdParamSchema.safeParse(id).success) {
      return invalidIdResponse();
    }

    const actor = await getActor();
    const input = await parseJsonBody(request, updateProjectGallerySchema);
    const updated = await updateProjectGallery(actor, id, input);
    return ok({ data: updated });
  } catch (error) {
    return handleRouteError(error, "PATCH /api/project-gallery/[id]");
  }
}

// DELETE /api/project-gallery/[id]
export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!projectGalleryIdParamSchema.safeParse(id).success) {
      return invalidIdResponse();
    }

    const actor = await getActor();
    const result = await deleteProjectGallery(actor, id);
    return ok({ data: { id: result.id } });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/project-gallery/[id]");
  }
}
