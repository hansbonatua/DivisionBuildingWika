export type Certificate = {
  image: string;
  alt: string;
  name: string;
  level: string;
  score: number;
};

export type GreenBuildingPublicPayload = {
  projectName?: unknown;
  imageUrl?: unknown;
  imageAlt?: unknown;
  level?: unknown;
  score?: unknown;
};

export function toLandingCertificate(item: GreenBuildingPublicPayload): Certificate | null {
  if (typeof item.projectName !== "string" || item.projectName.length === 0) {
    return null;
  }
  if (typeof item.imageUrl !== "string" || item.imageUrl.length === 0) {
    return null;
  }
  return {
    image: item.imageUrl,
    alt:
      typeof item.imageAlt === "string" && item.imageAlt.length > 0
        ? item.imageAlt
        : item.projectName,
    name: item.projectName,
    level: typeof item.level === "string" ? item.level.trim() : "",
    score: typeof item.score === "number" && Number.isFinite(item.score) ? item.score : 0,
  };
}
