import {
  stakeholderIdParamSchema,
  updateStakeholderSchema,
} from "@/lib/stakeholder/schema";
import {
  deleteStakeholder,
  getStakeholder,
  updateStakeholder,
} from "@/lib/stakeholder/service";
import {
  getActor,
  handleRouteError,
  invalidIdResponse,
  ok,
  parseJsonBody,
} from "../_helpers";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/stakeholder/[id]
export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!stakeholderIdParamSchema.safeParse(id).success) {
      return invalidIdResponse();
    }

    const actor = await getActor();
    const result = await getStakeholder(actor, id);
    return ok({ data: result });
  } catch (error) {
    return handleRouteError(error, "GET /api/stakeholder/[id]");
  }
}

// PATCH /api/stakeholder/[id]
export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!stakeholderIdParamSchema.safeParse(id).success) {
      return invalidIdResponse();
    }

    const actor = await getActor();
    const input = await parseJsonBody(request, updateStakeholderSchema);
    const updated = await updateStakeholder(actor, id, input);
    return ok({ data: updated });
  } catch (error) {
    return handleRouteError(error, "PATCH /api/stakeholder/[id]");
  }
}

// DELETE /api/stakeholder/[id]
export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!stakeholderIdParamSchema.safeParse(id).success) {
      return invalidIdResponse();
    }

    const actor = await getActor();
    const result = await deleteStakeholder(actor, id);
    return ok({ data: result });
  } catch (error) {
    return handleRouteError(error, "DELETE /api/stakeholder/[id]");
  }
}
