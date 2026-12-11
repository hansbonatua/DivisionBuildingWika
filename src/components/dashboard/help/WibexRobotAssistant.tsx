"use client";

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import type { TechnicalHelpLinkDto } from "@/lib/technical-help/types";
import HelpLinkAdminDialog from "./HelpLinkAdminDialog";

// Wibex Help Assistant — floating robot in the dashboard.
//
// Three interactions, as specified:
//   1. a speech bubble to the LEFT of the robot lists the help links coming
//      from the database; each item opens its URL in a new tab (all roles);
//   2. a wrench to the RIGHT of the robot (Admin only) opens the CRUD dialog;
//   3. an X at the TOP-LEFT of the robot hides the assistant, and a small "?"
//      button brings it back. The choice is remembered in localStorage.
//
// `canManageHelp` is computed on the server from the session. This component
// never reads a role and never guesses: hiding the wrench is presentation only,
// and every mutation is re-authorized by the API.
//
// The link list is a prop, not a client fetch: app/dashboard/layout.tsx already
// read it on the server, so the bubble is filled on first paint. After the
// dialog saves, it calls router.refresh(), which re-renders that layout and
// replaces `initialLinks`.

const HIDDEN_STORAGE_KEY = "wibex_help_hidden";
// Fired in the same tab after a write: the native `storage` event only reaches
// other tabs, so this keeps every mounted assistant in sync locally.
const HIDDEN_CHANGE_EVENT = "wibex-help-hidden-change";

function isHiddenInStorage(): boolean {
  try {
    return window.localStorage.getItem(HIDDEN_STORAGE_KEY) === "1";
  } catch {
    // Private mode or blocked storage: stay visible rather than crash.
    return false;
  }
}

function subscribeToHidden(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(HIDDEN_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(HIDDEN_CHANGE_EVENT, onChange);
  };
}

function writeHidden(hidden: boolean): void {
  try {
    if (hidden) {
      window.localStorage.setItem(HIDDEN_STORAGE_KEY, "1");
    } else {
      window.localStorage.removeItem(HIDDEN_STORAGE_KEY);
    }
  } catch {
    // Ignore: the in-memory subscription still updates this tab.
  }
  window.dispatchEvent(new Event(HIDDEN_CHANGE_EVENT));
}

export default function WibexRobotAssistant({
  initialLinks,
  canManageHelp,
}: {
  initialLinks: TechnicalHelpLinkDto[];
  canManageHelp: boolean;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);

  // Read the saved flag through useSyncExternalStore: the server snapshot is
  // always "visible", so the first paint matches the server HTML and there is
  // no hydration mismatch. No state is copied in an effect.
  const isHidden = useSyncExternalStore(
    subscribeToHidden,
    isHiddenInStorage,
    () => false,
  );

  // No local copy of the list: the server is the single source of truth. After a
  // save the dialog calls router.refresh(), the layout re-reads the rows and
  // this prop is replaced, so the bubble can never drift from the database.
  const links = initialLinks;

  if (isHidden) {
    return (
      <div className="fixed right-6 bottom-6 z-40 print:hidden">
        <button
          type="button"
          onClick={() => writeHidden(false)}
          aria-label="Tampilkan Wibex Help Assistant"
          title="Tampilkan bantuan Wibex"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-outline bg-white text-lg font-bold text-primary shadow-lg transition-colors hover:bg-secondary hover:text-white"
        >
          ?
        </button>
      </div>
    );
  }

  return (
    <>
    {/* `print:hidden`: the assistant is navigation UI, not content. */}
    <div className="fixed right-6 bottom-6 z-40 flex max-w-[calc(100vw-3rem)] items-end justify-end gap-3 print:hidden">
      {links.length > 0 ? (
        <div
          role="complementary"
          aria-label="Bantuan Wibex"
          className="relative max-w-[min(20rem,calc(100vw-9rem))] rounded-2xl border border-outline/60 bg-white/95 px-4 py-3 shadow-lg backdrop-blur"
        >
          {/* Bubble tail pointing at the robot. */}
          <span
            aria-hidden="true"
            className="absolute -right-1.5 bottom-6 h-3 w-3 rotate-45 border-t border-r border-outline/60 bg-white"
          />
          <p className="text-[10px] font-bold tracking-[0.16em] text-secondary uppercase">
            Pusat Bantuan
          </p>
          <ul
            className={
              links.length > 3
                ? "mt-2 max-h-40 space-y-1 overflow-y-auto pr-1"
                : "mt-2 space-y-1"
            }
          >
            {links.map((link) => (
              <li key={link.id}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-blue-50"
                >
                  <span className="min-w-0 leading-snug">{link.name}</span>
                  <svg
                    aria-hidden="true"
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0 text-primary/30 transition-colors group-hover:text-secondary"
                  >
                    <path d="M15 3h6v6" />
                    <path d="M10 14 21 3" />
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="relative shrink-0">
        <Image
          src="/asset/Wibex-Robot.png"
          alt="Wibex Help Assistant"
          width={132}
          height={84}
          // Decorative helper: never block the dashboard's first paint.
          priority={false}
          className="animate-float h-auto w-[104px] drop-shadow-lg sm:w-[132px]"
        />

        {/* Hide: top-left corner of the robot, away from the wrench on the right. */}
        <button
          type="button"
          onClick={() => {
            setDialogOpen(false);
            writeHidden(true);
          }}
          aria-label="Sembunyikan bantuan Wibex"
          title="Sembunyikan bantuan"
          className="absolute -top-1 -left-1 flex h-8 w-8 items-center justify-center rounded-full border border-outline bg-white text-primary shadow-md transition-colors hover:bg-secondary hover:text-white"
        >
          <svg
            aria-hidden="true"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        {canManageHelp ? (
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            aria-label="Kelola bantuan"
            title="Kelola bantuan"
            className="absolute -top-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-outline bg-white text-primary shadow-md transition-colors hover:bg-secondary hover:text-white"
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </svg>
          </button>
        ) : null}
      </div>

    </div>

    {/* Rendered OUTSIDE the z-40 container on purpose: `z-40` creates a stacking
        context, so a fixed child could never rise above the z-50 header. */}
    {dialogOpen && canManageHelp ? (
      <HelpLinkAdminDialog initialLinks={links} onClose={() => setDialogOpen(false)} />
    ) : null}
    </>
  );
}
