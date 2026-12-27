import type { RefObject } from "react";

import { Plus, RefreshCw, SkipBack, SkipForward, Trash2, TriangleAlert } from "lucide-react";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { MusicControls } from "@/hooks/use-music";
import type { ParsedLink } from "@/lib/music/link";
import type { SourceKind } from "@/lib/music/music";
import type { MusicProblem } from "@/lib/music/problem";

import { Button } from "@/components/ui/button";
import { describeLink, MAX_ADDRESS_LENGTH, parseLink } from "@/lib/music/link";
import { EXAMPLE_LINK, MAX_LINK_NAME_LENGTH } from "@/lib/music/music";
import { cn } from "@/lib/utils";

import { LevelSlider } from "./level-slider";
import { SourceIcon } from "./music-icons";

const fieldClassName = "h-12 w-full min-w-0 rounded-md border border-input bg-secondary px-3.5 text-[17px] text-ellipsis transition-[border-color] duration-140 ease-flow placeholder:text-muted-foreground placeholder:opacity-100 hover:border-border-hover";

/** On a phone text of 16 px and more keeps the page from zooming in. */
const linkFieldClassName = `${fieldClassName} text-base`;

type MusicPageProps = {
  music: MusicControls;
  /** The buttons come before the list, because only a few rows fit. */
  low: boolean;
};

export function MusicPage({ music, low }: MusicPageProps) {
  const fieldRef = useRef<HTMLInputElement>(null);
  const { link, links, files, frameOpen, problem } = music;
  const own = music.filesChosen || link?.kind === "radio";
  const list = <SourceList music={music} fieldRef={fieldRef} />;

  return (
    <div className={cn("flex flex-col gap-3", frameOpen && "pt-3")}>
      {frameOpen && link?.kind === "spotify" && !low && (
        <p className="-my-0.5 text-[15px]/5.5 text-muted-foreground max-sm:hidden">Only short previews? Sign in to Spotify in this browser.</p>
      )}
      {links.length === 0 && files === null && (
        <p className="text-[15px]/5.5 text-muted-foreground">Play Spotify, YouTube, a radio station or your own files.</p>
      )}
      <LinkField music={music} ref={fieldRef} />
      {!low && list}
      {problem && <MusicProblemNote problem={problem} onRetry={music.play} />}
      {own && (
        <LevelSlider label="Volume" value={music.volume} onChange={volume => void music.setVolume(volume)} />
      )}
      <MusicButtons music={music} />
      {low && list}
    </div>
  );
}

function MusicButtons({ music }: { music: MusicControls }) {
  const { active, link, filesChosen, files, problem, frame, own, player } = music;
  const inputRef = useRef<HTMLInputElement>(null);
  const paused = frame.status === "paused";
  const skips = filesChosen && files !== null && files.count > 1;
  // The message has the next step. Only a skipped file does not stop the others.
  const failed = filesChosen
    ? own.status === "failed"
    : problem !== null;
  const main = active || ((link || filesChosen) && !failed);

  const mainButton = main && (
    <Button
      variant={active && !paused
        ? "secondary"
        : "default"}
      className="flex-1 px-4"
      onClick={paused
        ? music.embed.play
        : active
          ? music.stop
          : music.play}
    >
      {paused
        ? "Continue"
        : active
          ? "Stop"
          : link?.kind === "spotify"
            ? "Show player"
            : "Play"}
    </Button>
  );

  return (
    <div className="flex flex-wrap gap-3">
      {skips
        ? (
            <div className="flex w-full gap-3">
              <Button variant="secondary" aria-label="Previous file" className="w-12 px-0 [&_svg]:size-5" onClick={() => player.skipFile(-1)}>
                <SkipBack aria-hidden="true" />
              </Button>
              {mainButton}
              <Button variant="secondary" aria-label="Next file" className="w-12 px-0 [&_svg]:size-5" onClick={() => player.skipFile(1)}>
                <SkipForward aria-hidden="true" />
              </Button>
            </div>
          )
        : mainButton}
      {paused && <Button variant="secondary" className="px-4" onClick={music.stop}>Stop</Button>}
      <Button variant="secondary" className="flex-1 px-4" onClick={() => inputRef.current?.click()}>Choose files</Button>
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        accept="audio/*"
        aria-label="Music files"
        onChange={(event) => {
          music.addFiles([
            ...event.target.files ?? [],
          ]);
          // The same files can be chosen again.
          event.target.value = "";
        }}
      />
    </div>
  );
}

/** Takes any link. A station has no name of its own, so the field for it appears below. */
function LinkField({ music, ref }: { music: MusicControls; ref: RefObject<HTMLInputElement | null> }) {
  const [text, setText] = useState("");
  const [trouble, setTrouble] = useState<"unknown" | "full" | null>(null);
  const [station, setStation] = useState<ParsedLink | null>(null);
  const noteId = useId();
  const empty = text.trim() === "";

  function save(parsed: ParsedLink, name?: string) {
    const saved = music.add(parsed, name);

    flushSync(() => {
      setStation(null);
      setText(saved ? "" : text);
      setTrouble(saved ? null : "full");
    });
    ref.current?.focus();
  }

  function submit() {
    if (empty) {
      if (music.link) {
        music.play();
      }

      return;
    }

    const parsed = parseLink(text);

    if (!parsed) {
      setTrouble("unknown");
    }
    else if (parsed.kind === "radio" && !music.links.some(({ address }) => address === parsed.address)) {
      setStation(parsed);
    }
    else {
      save(parsed);
    }
  }

  return (
    <>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input
          ref={ref}
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-label="Link"
          aria-invalid={trouble !== null}
          aria-describedby={trouble
            ? noteId
            : undefined}
          placeholder="Spotify, YouTube or radio link"
          maxLength={MAX_ADDRESS_LENGTH}
          value={text}
          className={linkFieldClassName}
          onChange={(event) => {
            setText(event.target.value);
            setTrouble(null);
            setStation(null);
          }}
        />
        <Button
          type="submit"
          variant="secondary"
          aria-label={empty
            ? "Load the player again"
            : "Open link"}
          disabled={empty && !music.link}
          className="w-12 px-0 [&_svg]:size-5"
        >
          <RefreshCw aria-hidden="true" />
        </Button>
      </form>
      {trouble && (
        <Note
          id={noteId}
          title={trouble === "full"
            ? "The list is full"
            : "This link cannot be played"}
          detail={trouble === "full"
            ? "Remove a link that you do not need."
            : "Paste a link from Spotify or YouTube, or an https address that leads to the sound itself."}
        />
      )}
      {station && (
        <StationForm
          key={station.address}
          station={station}
          onAdd={name => save(station, name)}
          onCancel={() => {
            flushSync(() => setStation(null));
            ref.current?.focus();
          }}
        />
      )}
    </>
  );
}

type StationFormProps = {
  station: ParsedLink;
  onAdd: (name: string) => void;
  onCancel: () => void;
};

function StationForm({ station, onAdd, onCancel }: StationFormProps) {
  const [name, setName] = useState(station.address === EXAMPLE_LINK.address
    ? EXAMPLE_LINK.name
    : "");
  const fieldId = useId();

  return (
    <form
      ref={revealForm}
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onAdd(name);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <label htmlFor={fieldId} className="text-[15px]/5.5 font-semibold">Name</label>
      <input
        id={fieldId}
        type="text"
        autoComplete="off"
        // Used if the field stays empty.
        placeholder={new URL(station.address).hostname}
        maxLength={MAX_LINK_NAME_LENGTH}
        value={name}
        className={fieldClassName}
        onChange={event => setName(event.target.value)}
      />
      <div className="flex gap-3 pt-1">
        <Button type="submit" className="flex-1">Add</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

function SourceList({ music, fieldRef }: { music: MusicControls; fieldRef: RefObject<HTMLInputElement | null> }) {
  const { files, filesChosen, links, link: chosen } = music;

  function remove(action: () => void) {
    flushSync(action);
    fieldRef.current?.focus();
  }

  if (links.length === 0 && files === null) {
    return (
      <Button
        variant="secondary"
        className="h-15 w-full justify-start gap-3 px-3.5 text-left"
        onClick={() => {
          flushSync(() => music.add(EXAMPLE_LINK, EXAMPLE_LINK.name));
          fieldRef.current?.focus();
        }}
      >
        <RowText kind="radio" name={EXAMPLE_LINK.name} detail="Radio, an example" />
        <Plus aria-hidden="true" className="size-4.5 text-muted-foreground" />
      </Button>
    );
  }

  return (
    // The padding is for the focus ring. A long list scrolls by itself, so that the player stays in sight.
    <div
      role="group"
      aria-label="Music"
      className={cn(
        "-m-1.5 flex shrink-0 flex-col gap-2 overflow-y-auto p-1.5 low:max-h-none",
        // Beside the tall player two rows fit, and a part of the next one tells that there are more.
        music.frameOpen && chosen?.kind === "spotify"
          ? "max-h-73 sm:max-h-39"
          : "max-h-73",
      )}
    >
      {files && (
        <SourceRow
          kind="files"
          name="Files"
          detail={files.count === 1
            ? files.name
            : `${files.index + 1} of ${files.count}, ${files.name}`}
          bright={filesChosen}
          selected={filesChosen}
          onChoose={music.chooseFiles}
          onRemove={() => remove(music.removeFiles)}
        />
      )}
      {links.map((link) => {
        const selected = link === chosen;
        const state = selected
          ? describeState(music)
          : null;

        return (
          <SourceRow
            key={link.id}
            kind={link.kind}
            name={link.name}
            detail={state === "connecting"
              ? "Connecting…"
              : state
                ? `${describeLink(link)}, ${state}`
                : describeLink(link)}
            bright={state === "playing"}
            selected={selected}
            onChoose={() => music.choose(link)}
            onRemove={() => remove(() => music.remove(link.id))}
          />
        );
      })}
    </div>
  );
}

function describeState({ link, own, frame }: MusicControls): "connecting" | "playing" | "paused" | null {
  const { linkId, status } = link?.kind === "radio"
    ? own
    : frame;

  if (linkId !== link?.id) {
    return null;
  }

  return status === "loading"
    ? "connecting"
    : status === "playing" || status === "paused"
      ? status
      : null;
}

type SourceRowProps = {
  kind: SourceKind;
  name: string;
  detail: string;
  bright: boolean;
  selected: boolean;
  onChoose: () => void;
  onRemove: () => void;
};

function SourceRow({ kind, name, detail, bright, selected, onChoose, onRemove }: SourceRowProps) {
  return (
    <div
      ref={selected
        ? revealRow
        : undefined}
      className={cn(
        "flex h-15 shrink-0 items-center rounded-md border bg-secondary transition-[border-color] duration-140 ease-flow",
        selected ? "border-primary shadow-[0_0_0_1px_var(--primary)]" : "hover:border-border-hover",
      )}
    >
      <Button variant="ghost" aria-pressed={selected} className="h-full min-w-0 flex-1 shrink justify-start gap-3 border-0 px-3.5 text-left" onClick={onChoose}>
        <RowText kind={kind} name={name} detail={detail} bright={bright} selected={selected} />
      </Button>
      {selected && (
        <Button variant="ghost" size="icon" aria-label={`Remove ${name}`} className="mr-1 [&_svg]:size-4" onClick={onRemove}>
          <Trash2 aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

function RowText({ kind, name, detail, bright = false, selected = false }: { kind: SourceKind; name: string; detail: string; bright?: boolean; selected?: boolean }) {
  return (
    <>
      <SourceIcon kind={kind} className={cn("size-4.5", selected ? "text-ring" : "text-muted-foreground")} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-base/5.75 font-medium">{name}</span>
        <span className={cn("truncate text-[15px]/5.5 font-normal", bright ? "text-ring" : "text-muted-foreground")}>{detail}</span>
      </span>
    </>
  );
}

export function MusicProblemNote({ problem: { title, detail, retry, site }, onRetry }: { problem: MusicProblem; onRetry: () => void }) {
  return (
    <Note title={title} detail={detail}>
      {(retry || site) && (
        <div className="-mb-2 -ml-3 flex flex-wrap">
          {retry && (
            <Button variant="ghost" size="quiet" className="text-ring" onClick={onRetry}>Try again</Button>
          )}
          {site && (
            <a href={site.address} target="_blank" rel="noreferrer" className="flex h-11 items-center rounded-md px-3 text-[15px] font-medium text-ring transition-[background-color] duration-140 ease-flow hover:bg-secondary active:bg-accent">
              {site.label}
            </a>
          )}
        </div>
      )}
    </Note>
  );
}

function Note({ id, title, detail, children }: { id?: string; title: string; detail: string; children?: React.ReactNode }) {
  return (
    <div id={id} className="flex gap-3 rounded-md bg-secondary px-3.75 py-3 text-[15px]/5.5">
      <TriangleAlert aria-hidden="true" className="mt-0.75 size-4 shrink-0 text-muted-foreground" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="font-semibold wrap-anywhere">{title}</p>
        <p className="text-muted-foreground">{detail}</p>
        {children}
      </div>
    </div>
  );
}

/** Starts typing at once, with the buttons in sight in a low window. */
function revealForm(form: HTMLFormElement | null) {
  form?.querySelector("input")?.focus({ preventScroll: true });
  form?.scrollIntoView({ block: "nearest" });
}

/** Scrolls only the list, because the window itself may be hidden. */
function revealRow(row: HTMLElement | null) {
  const list = row?.parentElement;

  if (!row || !list) {
    return;
  }

  const outer = list.getBoundingClientRect();
  const inner = row.getBoundingClientRect();

  if (inner.top < outer.top || inner.bottom > outer.bottom) {
    list.scrollTop += inner.top - outer.top - 6;
  }
}
