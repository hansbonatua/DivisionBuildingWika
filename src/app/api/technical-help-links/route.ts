import { NextResponse } from "next/server";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { getPermittedActor } from "@/lib/auth/require-permission";
import { mapTechnicalHelpError } from "@/lib/technical-help/error-response";
import { technicalHelpLinkWriteSchema } from "@/lib/technical-help/schema";
import * as technicalHelpService from "@/lib/technical-help/service";

// Wibex Help Assistant API — the collection.
//
//   GET  → every canonical role (VIEW); the robot bubble reads this list
//   POST → Admin only (MANAGE); creates one help link
//
// The actor always comes from the server session, never from the body. POST
// asserts the permission here AND again inside the service, so a skipped route
// guard still cannot mutate anything.

export async function GET() {
  try {
    const auth = await getPermittedActor(PERMISSIONS.TECHNICAL_HELP_VIEW);
    if ("response" in auth) return auth.response;

    const data = await technicalHelpService.listTechnicalHelpLinks(auth.actor);
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    const mapped = mapTechnicalHelpError(error);
    if (mapped) return mapped;
    console.error("GET /api/technical-help-links failed", error);
    return NextResponse.json(
      { error: { message: "Internal server error" } },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getPermittedActor(PERMISSIONS.TECHNICAL_HELP_MANAGE);
    if ("response" in auth) return auth.response;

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
      const data = await technicalHelpService.createTechnicalHelpLink(
        auth.actor,
        parsed.data,
      );
      return NextResponse.json({ data }, { status: 201 });
    } catch (error) {
      const mapped = mapTechnicalHelpError(error);
      if (mapped) return mapped;
      throw error;
    }
  } catch (error) {
    const mapped = mapTechnicalHelpError(error);
    if (mapped) return mapped;
    console.error("POST /api/technical-help-links failed", error);
    return NextResponse.json(
      { error: { message: "Internal server error" } },
      { status: 500 },
    );
  }
}
