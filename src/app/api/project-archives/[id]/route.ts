import {
  projectArchiveIdParamSchema,
  updateProjectArchiveSchema,
} from "@/lib/project-archive/schema";
import {
  deleteProjectArchive,
  updateProjectArchive,
} from "@/lib/project-archive/service";
import {
  getActor,
  handleRouteError,
  invalidIdResponse,
  ok,
  parseJsonBody,
} from "../_helpers";

type RouteContext = { params: Promise<{ id: string }> };

// PATCH /api/project-archives/[id]
export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!projectArchiveIdParamSchema.safeParse(id).success) {
      return invalidIdResponse();
    }

    const actor = await getActor();
    const input = await parseJsonBody(request, updateProjectArchiveSchema);
    const updated = await updateProjectArchive(actor, id, input);
    return ok({ data: updated });
  } catch (error) {
    return handleRouteError(error, "PATCH /api/project-archives/[id]");
  }
}

// DELETE /api/project-archives/[id]
export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!projectArchiveIdParamSchema.safeParse(id).success) {
      return invalidIdResponse();
    }

    const actor = await getActor();
    const result = await deleteProjectArchive(actor, id);
    return ok({ data: result });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/project-archives/[id]");
  }
}
