"use client";

import type { ProjectArchiveItem } from "@/components/dashboard/project-archive/types";

// One archive card. The whole card opens the Drive link in a new tab.

const CARD_CLASS =
  "group flex h-full flex-col overflow-hidden rounded-xl border border-outline bg-surface text-left shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-secondary/40 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary/40";

export default function ProjectArchiveCard({
  item,
}: {
  item: ProjectArchiveItem;
}) {
  return (
    <a
      href={item.drive_url}
      target="_blank"
      rel="noopener noreferrer"
      className={CARD_CLASS}
      aria-label={`Buka ${item.name} di tab baru`}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
        {item.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumbnail_url}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/asset/wibex-icon.png"
            alt=""
            loading="lazy"
            className="h-full w-full object-contain p-8 opacity-60"
          />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-secondary shadow-sm">
          {item.year}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-primary">
          {item.name}
        </h3>
        <div className="mt-auto flex items-center justify-end gap-2 pt-2 text-[11px] font-semibold text-primary/50">
          <span className="text-secondary">Buka link ↗</span>
        </div>
      </div>
    </a>
  );
}
