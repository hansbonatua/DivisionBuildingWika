// Client-side error reader for the Stakeholder API. Keeps one consistent
// message shape across the table and the editor instead of showing raw status
// codes.

type StakeholderApiErrorBody = {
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

export async function readStakeholderApiError(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const body = (await response.json()) as StakeholderApiErrorBody;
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
    return "Anda tidak memiliki akses untuk mengubah Stakeholder.";
  }
  if (response.status === 404) {
    return "Data tidak ditemukan. Muat ulang halaman.";
  }
  if (response.status === 409) {
    return "Stakeholder dengan nama tersebut sudah ada.";
  }
  return fallback;
}
