import { Trash2, TriangleAlert, Volume2, VolumeX } from "lucide-react";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { SoundControls } from "@/hooks/use-sounds";
import type { Mix, SoundSettings } from "@/lib/audio/mix";

import { Button } from "@/components/ui/button";
import { SOUNDS } from "@/lib/audio/catalog";
import { chooseMix, deleteMix, findMix, MAX_MIX_NAME_LENGTH, saveMix, setLevel } from "@/lib/audio/mix";

import type { ToolWindowState } from "./tool-window";

import { LevelSlider } from "./level-slider";
import { ToolWindow } from "./tool-window";

type SoundsWindowProps = ToolWindowState & {
  sounds: SoundSettings;
  controls: SoundControls;
  onChange: (sounds: SoundSettings) => void;
};

export function SoundsWindow({ sounds, controls, onChange, ...state }: SoundsWindowProps) {
  const { engine, playing, muted, status } = controls;
  const [naming, setNaming] = useState(false);
  const mixesTitleId = useId();
  const rowsRef = useRef<HTMLDivElement>(null);
  const saveButtonRef = useRef<HTMLButtonElement>(null);

  if (naming && !state.shown) {
    setNaming(false);
  }

  function stopNaming() {
    flushSync(() => setNaming(false));
    saveButtonRef.current?.focus();
  }

  // The button gives way to the slider, which takes the focus.
  function retry(id: string) {
    flushSync(() => engine.retry(id));
    rowsRef.current?.querySelector<HTMLElement>(`[data-sound="${id}"] input`)?.focus();
  }

  return (
    <ToolWindow title="Sounds" className="[--tool-width:440px]" {...state}>
      <div className="flex flex-col gap-0.5 px-5 pt-3 pb-5 max-sm:pb-6">
        {sounds.mixes.length > 0 && (
          <div className="flex flex-col gap-2 pb-2.5">
            <h3 id={mixesTitleId} className="text-[15px]/5.5 font-semibold">Mixes</h3>
            {/* On a phone two rows show, so the sheet leaves the timer in sight. The padding is for the focus ring. */}
            <div role="group" aria-labelledby={mixesTitleId} className="-m-1.5 flex flex-wrap gap-2 p-1.5 max-sm:max-h-29 max-sm:overflow-y-auto">
              {sounds.mixes.map(mix => (
                <MixButton
                  key={mix.name}
                  mix={mix}
                  selected={mix.name === sounds.mix}
                  onChoose={() => onChange(chooseMix(sounds, mix.name))}
                  onDelete={() => {
                    flushSync(() => onChange(deleteMix(sounds, mix.name)));
                    saveButtonRef.current?.focus();
                  }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={rowsRef} className="flex flex-col gap-0.5">
          {SOUNDS.map(({ id, name }) => {
            const level = sounds.levels[id] ?? 0;

            return (
              <div key={id} data-sound={id}>
                {status[id] === "failed"
                  ? <FailedSound name={name} onRetry={() => retry(id)} />
                  : (
                      <LevelSlider
                        label={name}
                        value={level}
                        text={levelText(level, status[id] === "loading")}
                        onChange={value => onChange(setLevel(sounds, id, value))}
                      />
                    )}
              </div>
            );
          })}
        </div>
        <div aria-hidden="true" className="my-2 h-px bg-border" />
        <LevelSlider
          label="Volume"
          value={sounds.volume}
          onChange={volume => onChange({ ...sounds, volume })}
        />
        {naming
          ? (
              <MixForm
                sounds={sounds}
                onCancel={stopNaming}
                onSave={(name) => {
                  onChange(saveMix(sounds, name));
                  stopNaming();
                }}
              />
            )
          : (
              <div className="flex flex-wrap gap-3 pt-3">
                <Button
                  variant={playing ? "secondary" : "default"}
                  className="flex-1"
                  onClick={playing ? engine.stop : engine.play}
                >
                  {playing ? "Stop" : "Play"}
                </Button>
                <Button
                  variant={muted ? "default" : "secondary"}
                  aria-label="Mute"
                  aria-pressed={muted}
                  className="w-12 px-0 [&_svg]:size-5"
                  onClick={() => engine.setMuted(!muted)}
                >
                  {muted
                    ? <VolumeX aria-hidden="true" />
                    : <Volume2 aria-hidden="true" />}
                </Button>
                <Button ref={saveButtonRef} variant="secondary" onClick={() => setNaming(true)}>Save mix</Button>
              </div>
            )}
      </div>
    </ToolWindow>
  );
}

function levelText(level: number, loading: boolean): string | undefined {
  if (level === 0) {
    return "Off";
  }

  return loading ? "…" : undefined;
}

type MixButtonProps = {
  mix: Mix;
  selected: boolean;
  onChoose: () => void;
  onDelete: () => void;
};

function MixButton({ mix, selected, onChoose, onDelete }: MixButtonProps) {
  if (!selected) {
    return (
      <Button variant="secondary" aria-pressed={false} className="h-11 max-w-full shrink px-3.5 text-[15px]" onClick={onChoose}>
        <span className="truncate">{mix.name}</span>
      </Button>
    );
  }

  return (
    <span ref={revealInList} className="flex max-w-full items-center rounded-md border border-primary bg-secondary shadow-[0_0_0_1px_var(--primary)]">
      <Button variant="ghost" aria-pressed={true} className="h-10.5 min-w-0 shrink pr-0.5 pl-3.5 text-[15px] hover:bg-transparent" onClick={onChoose}>
        <span className="truncate">{mix.name}</span>
      </Button>
      <Button variant="ghost" size="icon" aria-label={`Delete ${mix.name}`} className="h-10.5 [&_svg]:size-4" onClick={onDelete}>
        <Trash2 aria-hidden="true" />
      </Button>
    </span>
  );
}

function FailedSound({ name, onRetry }: { name: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-11 items-center gap-2.5 text-[15px]/5.5">
      <TriangleAlert aria-hidden="true" className="size-4.5 shrink-0 text-muted-foreground" />
      <span className="flex-1">{`${name} did not load`}</span>
      <Button variant="ghost" className="h-11 px-3 text-[15px] text-ring" aria-label={`Try again: ${name}`} onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

type MixFormProps = {
  sounds: SoundSettings;
  onSave: (name: string) => void;
  onCancel: () => void;
};

/** Takes the place of the buttons while a mix gets its name. */
function MixForm({ sounds, onSave, onCancel }: MixFormProps) {
  const [name, setName] = useState("");
  const fieldId = useId();

  return (
    <form
      ref={revealForm}
      className="flex flex-col gap-2 pt-3"
      onSubmit={(event) => {
        event.preventDefault();

        if (name.trim() !== "") {
          onSave(name);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <label htmlFor={fieldId} className="text-[15px]/5.5 font-semibold">Name this mix</label>
      <input
        id={fieldId}
        type="text"
        autoComplete="off"
        maxLength={MAX_MIX_NAME_LENGTH}
        value={name}
        className="h-12 w-full rounded-md border border-input bg-secondary px-3.5 text-[17px] transition-[border-color] duration-140 ease-flow hover:border-border-hover"
        onChange={event => setName(event.target.value)}
      />
      <div className="flex gap-3 pt-1.5">
        <Button type="submit" disabled={name.trim() === ""} className="flex-1">
          {findMix(sounds, name)
            ? "Replace"
            : "Save"}
        </Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

/** Scrolls only the list, because the window itself may be hidden. */
function revealInList(element: HTMLElement | null) {
  const list = element?.parentElement;

  if (!element || !list) {
    return;
  }

  const outer = list.getBoundingClientRect();
  const inner = element.getBoundingClientRect();

  if (inner.top < outer.top || inner.bottom > outer.bottom) {
    list.scrollTop += inner.top - outer.top - 6;
  }
}

/** Starts typing at once, with the buttons in sight in a low window. */
function revealForm(form: HTMLFormElement | null) {
  form?.querySelector("input")?.focus({ preventScroll: true });
  form?.scrollIntoView({ block: "end" });
}
