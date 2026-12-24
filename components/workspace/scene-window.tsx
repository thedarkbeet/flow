import type { Ref } from "react";

import { Check, ChevronDown, ChevronUp, ImageOff, X } from "lucide-react";
import Image from "next/image";
import { useId, useState } from "react";

import type { Scene } from "@/lib/scenes/catalog";
import type { Weather, WeatherKind } from "@/lib/scenes/weather";

import { Button } from "@/components/ui/button";
import { SCENES } from "@/lib/scenes/catalog";
import { cn } from "@/lib/utils";

import { windowSurface } from "./window";

const WEATHER_NAMES: Record<WeatherKind, string> = {
  off: "Off",
  rain: "Rain",
  snow: "Snow",
};

type SceneWindowProps = {
  ref: Ref<HTMLElement>;
  shown: boolean;
  collapsed: boolean;
  /** Requests the small pictures. False until the window first opens, so the chosen scene loads first. */
  withPictures: boolean;
  sceneId: string;
  failedSceneId: string | null;
  weather: Weather;
  reducedMotion: boolean;
  titleRef: Ref<HTMLHeadingElement>;
  onToggleCollapsed: () => void;
  onHide: () => void;
  onChooseScene: (id: string) => void;
  onChangeWeather: (weather: Partial<Weather>) => void;
};

export function SceneWindow({
  ref,
  shown,
  collapsed,
  withPictures,
  sceneId,
  failedSceneId,
  weather,
  reducedMotion,
  titleRef,
  onToggleCollapsed,
  onHide,
  onChooseScene,
  onChangeWeather,
}: SceneWindowProps) {
  const weatherTitleId = useId();

  return (
    <section
      ref={ref}
      aria-label="Scene"
      data-shown={shown}
      className={cn(windowSurface, "scene-window presence flex flex-col data-[shown=false]:translate-y-2")}
    >
      <div className="relative z-10 flex h-12 shrink-0 items-center pr-1 pl-5">
        <h2 ref={titleRef} tabIndex={-1} className="mr-auto rounded-sm text-[15px]/6 font-semibold">Scene</h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label={collapsed ? "Expand scene" : "Collapse scene"}
          className="max-sm:hidden"
          onClick={onToggleCollapsed}
        >
          {collapsed
            ? <ChevronDown aria-hidden="true" />
            : <ChevronUp aria-hidden="true" />}
        </Button>
        <Button variant="ghost" size="icon" aria-label="Hide scene" onClick={onHide}>
          <X aria-hidden="true" />
        </Button>
      </div>
      <div
        className={cn(
          "grid min-h-0 transition-[grid-template-rows,visibility] duration-200 ease-flow",
          collapsed ? "sm:invisible sm:grid-rows-[0fr]" : "grid-rows-[1fr]",
        )}
      >
        {/* The negative margin leaves room for the focus ring inside the scroll area. */}
        <div className="-mt-2 min-h-0 overflow-x-hidden overflow-y-auto">
          <div className="flex flex-col gap-4 px-5 pt-3 pb-3.5 max-sm:pb-6">
            <div className="grid grid-cols-3 gap-2.5">
              {SCENES.map(scene => (
                <SceneCard
                  key={scene.id}
                  scene={scene}
                  selected={scene.id === sceneId}
                  failed={scene.id === failedSceneId}
                  withPicture={withPictures}
                  onChoose={() => onChooseScene(scene.id)}
                />
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <h3 id={weatherTitleId} className="text-[15px]/5.5 font-semibold">Weather</h3>
              <div role="group" aria-labelledby={weatherTitleId} className="flex gap-1 rounded-md border bg-secondary p-0.75">
                {(["off", "rain", "snow"] as const).map(kind => (
                  <Button
                    key={kind}
                    variant="ghost"
                    size="segment"
                    aria-pressed={weather.kind === kind}
                    onClick={() => onChangeWeather({ kind })}
                  >
                    {WEATHER_NAMES[kind]}
                  </Button>
                ))}
              </div>
            </div>
            {weather.kind !== "off" && (reducedMotion
              ? (
                  <p className="-mt-1 mb-1.5 text-[15px]/5.5 text-muted-foreground">
                    {`${WEATHER_NAMES[weather.kind]} stands still because your device asks for less motion.`}
                  </p>
                )
              : (
                  <label className="grid grid-cols-[80px_minmax(0,1fr)_44px] items-center gap-3.5 text-[15px]/11">
                    Intensity
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={weather.intensity}
                      aria-valuetext={`${weather.intensity}%`}
                      className="slider"
                      style={{ "--value": weather.intensity / 100 } as React.CSSProperties}
                      onChange={event => onChangeWeather({ intensity: event.target.valueAsNumber })}
                    />
                    <span aria-hidden="true" className="text-right text-muted-foreground tabular-nums">
                      {`${weather.intensity}%`}
                    </span>
                  </label>
                ))}
          </div>
        </div>
      </div>
    </section>
  );
}

type SceneCardProps = {
  scene: Scene;
  selected: boolean;
  /** The scene itself did not load. */
  failed: boolean;
  withPicture: boolean;
  onChoose: () => void;
};

function SceneCard({ scene, selected, failed, withPicture, onChoose }: SceneCardProps) {
  const [pictureFailed, setPictureFailed] = useState(false);
  const missing = failed || pictureFailed;

  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-md border bg-secondary text-left text-sm font-medium transition-[border-color] duration-140 ease-flow hover:border-border-hover",
        selected && "border-primary shadow-[0_0_0_1px_var(--primary)] hover:border-primary",
      )}
      onClick={() => {
        setPictureFailed(false);
        onChoose();
      }}
    >
      <span className="scene-picture relative flex w-full shrink-0 items-center justify-center text-muted-foreground" style={{ backgroundColor: scene.fallbackColor }}>
        {missing && <ImageOff aria-hidden="true" className="size-6" />}
        {withPicture && !missing && (
          <Image
            fill
            src={scene.image.src}
            alt=""
            sizes="160px"
            draggable={false}
            className="object-cover"
            style={{ objectPosition: scene.image.position }}
            onError={() => setPictureFailed(true)}
          />
        )}
      </span>
      <span className="px-2.25 pt-2.25 pb-2.5 leading-4.75">
        {scene.name}
        {failed && <span className="block text-[13px]/4.5 font-normal text-muted-foreground">Did not load</span>}
      </span>
      {selected && (
        <span aria-hidden="true" className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-4" />
        </span>
      )}
    </button>
  );
}
