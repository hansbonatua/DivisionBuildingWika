import { NextResponse } from "next/server";
import { TechnicalHelpForbiddenError } from "@/lib/technical-help/access";
import {
  TechnicalHelpDuplicateNameError,
  TechnicalHelpLinkNotFoundError,
} from "@/lib/technical-help/service";

// Shared HTTP mapping for the two Technical Help route files.
//
// Kept in the module (not duplicated per route) so GET/POST/PATCH/DELETE always
// answer with the same status codes: 403 permission, 404 missing row, 409
// duplicate name. Returns null for unrelated errors so the caller can decide
// between rethrowing (inner try) and a 500 (outer try).
export function mapTechnicalHelpError(error: unknown): NextResponse | null {
  if (error instanceof TechnicalHelpForbiddenError) {
    return NextResponse.json({ error: { message: error.message } }, { status: 403 });
  }
  if (error instanceof TechnicalHelpLinkNotFoundError) {
    return NextResponse.json({ error: { message: error.message } }, { status: 404 });
  }
  if (error instanceof TechnicalHelpDuplicateNameError) {
    return NextResponse.json({ error: { message: error.message } }, { status: 409 });
  }
  return null;
}
