"use client";

// Pure CSS watermark: no state, no effect, no client data.
//
// A small SVG tile holds the rotated text and repeats as a background image, so
// the browser paints the pattern once and the overlay never blocks the document
// underneath (pointer-events-none).

const TILE_WIDTH = 320;
const TILE_HEIGHT = 200;
const FONT_SIZE = 20;
const ROTATION_DEGREES = -30;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildTile(label: string): string {
  const centerX = TILE_WIDTH / 2;
  const centerY = TILE_HEIGHT / 2;
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_WIDTH}" height="${TILE_HEIGHT}" viewBox="0 0 ${TILE_WIDTH} ${TILE_HEIGHT}">`,
    `<text x="${centerX}" y="${centerY}" fill="#0f172a" font-family="Arial, Helvetica, sans-serif" font-size="${FONT_SIZE}" font-weight="700" text-anchor="middle" dominant-baseline="middle" transform="rotate(${ROTATION_DEGREES} ${centerX} ${centerY})">${escapeXml(label)}</text>`,
    "</svg>",
  ].join("");
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export default function WatermarkOverlay({ text }: { text: string }) {
  const label = text.trim();
  if (!label) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 select-none opacity-10"
      style={{
        backgroundImage: buildTile(label),
        backgroundRepeat: "repeat",
        backgroundSize: `${TILE_WIDTH}px ${TILE_HEIGHT}px`,
      }}
    />
  );
}
