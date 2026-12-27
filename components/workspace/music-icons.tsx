import type { ReactNode } from "react";

import { Music } from "lucide-react";

import type { SourceKind } from "@/lib/music/music";

/** Lucide has no signs for these sources, so they are drawn in its style. */
const SHAPES: Record<Exclude<SourceKind, "files">, ReactNode> = {
  radio: (
    <>
      <rect x="3" y="9" width="18" height="12" rx="2" />
      <path d="M6 9 17 3.5" />
      <circle cx="16" cy="15" r="2" />
      <path d="M7 13.5h4M7 16.5h4" />
    </>
  ),
  youtube: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="m10 9 5 3-5 3Z" />
    </>
  ),
  spotify: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M7.5 9.8c3-.9 6.3-.6 9 .8M8 12.8c2.5-.7 5.2-.4 7.4.8M8.6 15.6c2-.5 4-.3 5.7.6" />
    </>
  ),
};

export function SourceIcon({ kind, className }: { kind: SourceKind; className?: string }) {
  return kind === "files"
    ? <Music aria-hidden="true" className={className} />
    : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
          {SHAPES[kind]}
        </svg>
      );
}
