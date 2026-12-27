import type { MusicControls } from "@/hooks/use-music";
import type { SoundControls } from "@/hooks/use-sounds";
import type { SoundSettings } from "@/lib/audio/mix";

import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

import type { ToolWindowState } from "./tool-window";

import { AmbientPage } from "./ambient-page";
import { MusicFrame } from "./music-frame";
import { MusicPage, MusicProblemNote } from "./music-page";
import { ToolWindow } from "./tool-window";

/** Too low for a title above the pages. The same as low: in globals.css. */
const LOW = "(height < 35rem)";

const PAGES = [
  ["ambient", "Ambient"],
  ["music", "Music"],
] as const;

export type SoundsPage = typeof PAGES[number][0];

type SoundsWindowProps = ToolWindowState & {
  page: SoundsPage;
  /** In Focus only the player of YouTube or Spotify stays. */
  playerOnly: boolean;
  sounds: SoundSettings;
  controls: SoundControls;
  music: MusicControls;
  onChange: (sounds: SoundSettings) => void;
  onChangePage: (page: SoundsPage) => void;
};

/** Two pages of sound that can play together: ambient sounds and one source of music. */
export function SoundsWindow({ page, playerOnly, sounds, controls, music, onChange, onChangePage, ...state }: SoundsWindowProps) {
  const low = useMediaQuery(LOW);
  const { frameOpen, link, problem } = music;
  const onMusic = playerOnly || page === "music";
  const frame = onMusic && frameOpen && link && link.kind !== "radio"
    ? link.kind
    : null;
  const inHeader = low && !playerOnly && !state.collapsed;
  const pages = <PageSwitch page={page} className={inHeader ? "flex-1" : "mb-3"} onChange={onChangePage} />;

  return (
    <ToolWindow
      tool="sounds"
      title={playerOnly && link
        ? link.name
        : "Sounds"}
      name={playerOnly
        ? "player"
        : "sounds"}
      className={cn("sounds-window", frame === "youtube"
        ? "[--tool-width:522px]"
        : "[--tool-width:440px]")}
      header={inHeader
        ? pages
        : undefined}
      inFocus={playerOnly}
      collapsible={!playerOnly && !low}
      {...state}
    >
      <div className="flex flex-col px-5 pt-3 pb-5 max-sm:pb-6">
        {!inHeader && !playerOnly && pages}
        {/* Moving or removing this element would load the player again. */}
        <MusicFrame embed={music.embed} kind={frame} />
        {!playerOnly && page === "ambient" && <AmbientPage shown={state.shown} sounds={sounds} controls={controls} onChange={onChange} />}
        {!playerOnly && page === "music" && <MusicPage music={music} low={low} />}
        {playerOnly && problem && <MusicProblemNote problem={problem} onRetry={music.play} />}
      </div>
    </ToolWindow>
  );
}

function PageSwitch({ page, className, onChange }: { page: SoundsPage; className: string; onChange: (page: SoundsPage) => void }) {
  return (
    <div role="group" aria-label="Kind of sound" className={cn("flex gap-1 rounded-md border bg-secondary p-0.75", className)}>
      {PAGES.map(([id, name]) => (
        <Button
          key={id}
          variant="ghost"
          size="segment"
          aria-pressed={page === id}
          onClick={() => onChange(id)}
        >
          {name}
        </Button>
      ))}
    </div>
  );
}
