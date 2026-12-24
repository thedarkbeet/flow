import { Minus, Plus } from "lucide-react";
import { useEffect, useRef } from "react";

import type { Durations } from "@/lib/timer/durations";

import { Button } from "@/components/ui/button";
import { stepDuration } from "@/lib/timer/durations";

const ROWS = [
  { key: "focus", label: "Focus" },
  { key: "shortBreak", label: "Short break" },
  { key: "longBreak", label: "Long break" },
] as const;

type TimerSettingsProps = {
  id: string;
  durations: Durations;
  onDurationChange: (key: keyof Durations, value: number) => void;
};

export function TimerSettings({ id, durations, onDurationChange }: TimerSettingsProps) {
  const ref = useRef<HTMLDivElement>(null);

  // In a short window the settings open below the visible part of the timer.
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest" });
  }, []);

  function renderStep(key: keyof Durations, label: string, direction: 1 | -1) {
    const next = stepDuration(key, durations[key], direction);

    return (
      <Button
        variant="secondary"
        size="step"
        aria-label={`${direction === 1
          ? "Lengthen"
          : "Shorten"} ${label.toLowerCase()}`}
        // At a limit the button keeps focus, so keyboard users do not lose their place.
        focusableWhenDisabled
        disabled={next === durations[key]}
        onClick={() => onDurationChange(key, next)}
      >
        {direction === 1
          ? <Plus aria-hidden="true" />
          : <Minus aria-hidden="true" />}
      </Button>
    );
  }

  return (
    <div ref={ref} id={id} role="group" aria-label="Timer settings" className="mt-1 flex scroll-mb-5 sm:scroll-mb-6 flex-col gap-2.5 border-t pt-4.5">
      {ROWS.map(({ key, label }) => (
        <div key={key} className="flex items-center gap-2">
          <span className="flex-1">{label}</span>
          {renderStep(key, label, -1)}
          <span aria-live="polite" className="w-17 text-center tabular-nums">
            {`${durations[key] / 60_000} min`}
          </span>
          {renderStep(key, label, 1)}
        </div>
      ))}
    </div>
  );
}
