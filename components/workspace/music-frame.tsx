import { useEffect, useRef } from "react";

import type { EmbedPlayer } from "@/lib/music/embed";

/** Lists that open over the windows. */
const POPUPS = "body > * :is([role=menu], [role=listbox])";

type MusicFrameProps = {
  embed: EmbedPlayer;
  /** Null hides the player without removing it. */
  kind: "youtube" | "spotify" | null;
};

/** The place for the player of a provider. Its content is not made by React. */
export function MusicFrame({ embed, kind }: MusicFrameProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current!;
    const sight = new IntersectionObserver(entries => embed.setCovered("scroll", !entries.at(-1)!.isIntersecting));
    let frame = 0;

    // Nothing may cover a YouTube player, not even a menu for a moment.
    const popups = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const place = host.getBoundingClientRect();

        embed.setCovered("menu", [
          ...document.querySelectorAll(POPUPS),
        ].some(popup => overlap(place, popup.getBoundingClientRect())));
      });
    });

    embed.setHost(host);
    sight.observe(host);
    popups.observe(document.body, { childList: true });

    return () => {
      cancelAnimationFrame(frame);
      popups.disconnect();
      sight.disconnect();
      embed.setHost(null);
    };
  }, [embed]);

  return <div ref={ref} data-kind={kind ?? "none"} className="music-frame" />;
}

function overlap(a: DOMRect, b: DOMRect): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}
