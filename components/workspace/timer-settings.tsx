import { Minus, Plus } from "lucide-react";
import { useEffect, useRef } from "react";

import type { TimerControls } from "@/hooks/use-timer";
import type { Durations } from "@/lib/timer/durations";

import { Button } from "@/components/ui/button";
import { useNotificationPermission } from "@/hooks/use-notifications";
import { stepDuration } from "@/lib/timer/durations";
import { cn } from "@/lib/utils";

import { BackupSettings } from "./backup-settings";

const ROWS = [
  { key: "focus", label: "Focus" },
  { key: "shortBreak", label: "Short break" },
  { key: "longBreak", label: "Long break" },
] as const;

type TimerSettingsProps = {
  id: string;
  controls: TimerControls;
};

export function TimerSettings({ id, controls }: TimerSettingsProps) {
  const { durations } = controls.settings;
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
        onClick={() => controls.setDuration(key, next)}
      >
        {direction === 1
          ? <Plus aria-hidden="true" />
          : <Minus aria-hidden="true" />}
      </Button>
    );
  }

  return (
    <div id={id} role="group" aria-label="Timer settings" className="mt-1 flex flex-col gap-2.5 border-t pt-4.5">
      {/* Backup is needed less often, so it does not push the timer out of sight. */}
      <div ref={ref} className="flex scroll-mb-5 flex-col gap-2.5 sm:scroll-mb-6">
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
        <NotificationSetting controls={controls} />
      </div>
      <BackupSettings controls={controls} />
    </div>
  );
}

function NotificationSetting({ controls }: { controls: TimerControls }) {
  const permission = useNotificationPermission();
  const blocked = permission === "denied";

  if (permission === "unsupported") {
    return null;
  }

  async function change(checked: boolean) {
    // The browser asks only here, after the person has turned the setting on.
    controls.setNotify(checked && await Notification.requestPermission() === "granted");
  }

  return (
    <>
      <label className={cn("flex h-11 items-center justify-between", blocked && "text-muted-foreground")}>
        Notify me when time is up
        <input
          type="checkbox"
          checked={controls.settings.notify && permission === "granted"}
          disabled={blocked}
          aria-describedby={blocked ? "notifications-blocked" : undefined}
          className="mr-2.75 size-5.5 rounded-sm accent-primary disabled:opacity-45"
          onChange={event => change(event.target.checked)}
        />
      </label>
      {blocked && (
        <p id="notifications-blocked" className="-mt-1.5 text-[15px]/5.5 text-muted-foreground">
          Notifications are blocked in your browser settings. Flow still shows when time is up.
        </p>
      )}
    </>
  );
}
