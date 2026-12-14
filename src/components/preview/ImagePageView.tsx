"use client";

// Plain image page. Dragging and the context menu are disabled so the preview
// behaves as view-only; the file is still an authenticated stream URL.

export default function ImagePageView({
  fileUrl,
  alt,
}: {
  fileUrl: string;
  alt: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- authenticated stream URL, not a static asset
    <img
      src={fileUrl}
      alt={alt}
      draggable={false}
      onContextMenu={(event) => event.preventDefault()}
      className="mx-auto block h-auto max-h-full w-auto max-w-full select-none rounded-lg border border-slate-200 bg-white shadow-sm"
    />
  );
}
