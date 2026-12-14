import { getRegulationDocumentFile } from "@/lib/regulation/service";
import {
  contentDispositionAttachment,
  contentDispositionInline,
} from "@/lib/storage/blob";
import {
  getActor,
  handleRouteError,
  invalidIdResponse,
  isUuid,
} from "../../../_helpers";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/regulation/document/[id]/file
//
// `?preview=1` streams the same authorized bytes as an inline document so the
// browser can render them; without it the response stays an attachment.
export async function GET(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!isUuid(id)) return invalidIdResponse();

    const actor = await getActor();
    const file = await getRegulationDocumentFile(actor, id);
    const isPreview = new URL(request.url).searchParams.get("preview") === "1";

    return new Response(file.stream, {
      status: 200,
      headers: {
        "Content-Type": file.contentType,
        "Content-Disposition": isPreview
          ? contentDispositionInline(file.fileName)
          : contentDispositionAttachment(file.fileName),
        "Content-Length": String(file.size),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return handleRouteError(
      error,
      "GET /api/regulation/document/[id]/file failed",
    );
  }
}
