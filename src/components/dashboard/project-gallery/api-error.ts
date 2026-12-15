// Client-side error reader for the Project Gallery API. Keeps one consistent
// message shape across the admin table and the dialogs instead of showing raw
// status codes.

type ProjectGalleryApiErrorBody = {
  error?: {
    message?: string;
    details?: Record<string, string[] | undefined>;
  };
};

function firstValidationDetail(
  details: Record<string, string[] | undefined> | undefined,
): string | null {
  if (!details) return null;
  for (const messages of Object.values(details)) {
    const message = messages?.find((value) => value.trim() !== "");
    if (message) return message;
  }
  return null;
}

export async function readProjectGalleryApiError(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const body = (await response.json()) as ProjectGalleryApiErrorBody;
    const detail = firstValidationDetail(body.error?.details);
    if (detail) return detail;
    if (body.error?.message && body.error.message.trim() !== "") {
      return body.error.message;
    }
  } catch {
    /* non-JSON error body */
  }

  if (response.status === 401) return "Sesi Anda berakhir. Silakan masuk kembali.";
  if (response.status === 403) {
    return "Anda tidak memiliki akses untuk mengubah Gallery Project.";
  }
  if (response.status === 404) {
    return "Data tidak ditemukan. Muat ulang halaman.";
  }
  if (response.status === 409) {
    return "Data berubah di tempat lain. Muat ulang lalu coba lagi.";
  }
  return fallback;
}
