import { NextResponse } from "next/server";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { getPermittedActor } from "@/lib/auth/require-permission";
import { mapTechnicalHelpError } from "@/lib/technical-help/error-response";
import { technicalHelpLinkWriteSchema } from "@/lib/technical-help/schema";
import * as technicalHelpService from "@/lib/technical-help/service";

// Wibex Help Assistant API — one link by id.
//
//   PATCH  → Admin only (MANAGE); replaces name + url
//   DELETE → Admin only (MANAGE); removes the row
//
// The actor always comes from the server session, never from the body, and the
// permission is asserted again inside the service.

type RouteContext = { params: Promise<{ id: string }> };

// Route handlers receive arbitrary path segments; reject a non-uuid before it
// reaches PostgreSQL (a raw cast would surface as a 500).
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function invalidIdResponse(): NextResponse {
  return NextResponse.json({ error: { message: "ID bantuan tidak valid" } }, { status: 400 });
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const auth = await getPermittedActor(PERMISSIONS.TECHNICAL_HELP_MANAGE);
    if ("response" in auth) return auth.response;

    const { id } = await context.params;
    if (!UUID_PATTERN.test(id)) return invalidIdResponse();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: { message: "Body harus berupa JSON yang valid" } },
        { status: 400 },
      );
    }

    const parsed = technicalHelpLinkWriteSchema.safeParse(body);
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
      const data = await technicalHelpService.updateTechnicalHelpLink(
        auth.actor,
        id,
        parsed.data,
      );
      return NextResponse.json({ data }, { status: 200 });
    } catch (error) {
      const mapped = mapTechnicalHelpError(error);
      if (mapped) return mapped;
      throw error;
    }
  } catch (error) {
    const mapped = mapTechnicalHelpError(error);
    if (mapped) return mapped;
    console.error("PATCH /api/technical-help-links/[id] failed", error);
    return NextResponse.json(
      { error: { message: "Internal server error" } },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const auth = await getPermittedActor(PERMISSIONS.TECHNICAL_HELP_MANAGE);
    if ("response" in auth) return auth.response;

    const { id } = await context.params;
    if (!UUID_PATTERN.test(id)) return invalidIdResponse();

    try {
      const data = await technicalHelpService.deleteTechnicalHelpLink(auth.actor, id);
      return NextResponse.json({ data }, { status: 200 });
    } catch (error) {
      const mapped = mapTechnicalHelpError(error);
      if (mapped) return mapped;
      throw error;
    }
  } catch (error) {
    const mapped = mapTechnicalHelpError(error);
    if (mapped) return mapped;
    console.error("DELETE /api/technical-help-links/[id] failed", error);
    return NextResponse.json(
      { error: { message: "Internal server error" } },
      { status: 500 },
    );
  }
}
