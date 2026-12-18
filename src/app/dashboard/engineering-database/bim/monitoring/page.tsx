import Link from "next/link";
import { BIM_MONITORING_URL } from "@/lib/engineering-database/monitoring";

// Monitoring BIM page. Auth + Engineering Database view access are enforced by
// the parent layout (src/app/dashboard/engineering-database/layout.tsx).
export default function BimMonitoringPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-outline pb-4 lg:flex-row lg:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <span className="rounded border border-blue-200 bg-blue-100 px-2 py-0.5 text-[11px] font-bold uppercase text-secondary">
              Core Enterprise
            </span>
            <span className="text-xs text-primary/50">•</span>
            <span className="text-xs text-primary/50">Engineering Databases</span>
            <span className="text-xs text-primary/50">•</span>
            <span className="text-xs text-primary/50">BIM</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">Monitoring BIM</h1>
          <p className="mt-1 max-w-3xl text-base text-primary/70">
            Pantau data monitoring BIM melalui Google Sheets.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href="/dashboard/engineering-database/bim"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-outline bg-white px-5 py-2.5 text-xs font-bold text-primary shadow-sm transition-all duration-150 hover:bg-background"
          >
            <span>Kembali</span>
          </Link>
          <a
            href={BIM_MONITORING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all duration-150 hover:bg-secondary"
          >
            <span>Buka di Google Sheets</span>
          </a>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-outline bg-surface shadow-sm">
        <iframe
          src={BIM_MONITORING_URL}
          title="Monitoring BIM"
          className="h-[80vh] w-full"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </section>

      <p className="text-xs text-primary/60">
        Bila data tidak tampil, buka di{" "}
        <a
          href={BIM_MONITORING_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-secondary underline hover:text-primary"
        >
          Google Sheets
        </a>
        .
      </p>
    </div>
  );
}
