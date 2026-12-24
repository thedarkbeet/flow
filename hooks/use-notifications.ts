import { useEffect, useRef, useSyncExternalStore } from "react";

import { describeCompletion } from "@/lib/timer/describe";

import type { TimerControls } from "./use-timer";

type Permission = NotificationPermission | "unsupported";

export function useNotificationPermission(): Permission {
  return useSyncExternalStore(subscribe, readPermission, () => "unsupported");
}

/** Shows a system notification when time runs out while Flow is not in use. */
export function useCompletionNotification({ timer, settings, problem }: TimerControls) {
  const runningId = useRef<string | null>(null);

  useEffect(() => {
    const finished = timer.status === "completed" && timer.interval.id === runningId.current;

    runningId.current = timer.status === "running"
      ? timer.interval.id
      : null;

    if (!finished || !settings.notify || readPermission() !== "granted" || document.hasFocus()) {
      return;
    }

    const { title, detail } = describeCompletion(timer, problem === null);

    try {
      // The tag keeps several tabs from repeating the message. The intention stays private.
      const notification = new Notification(title, { body: detail, tag: timer.interval.id });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    }
    catch {
      // The timer window and the tab title still show that time is up.
    }
  }, [timer, settings.notify, problem]);
}

function readPermission(): Permission {
  // Browsers on Android have the constructor, but it always throws there.
  return "Notification" in window && !navigator.userAgent.includes("Android")
    ? Notification.permission
    : "unsupported";
}

function subscribe(callback: () => void): () => void {
  let status: PermissionStatus | undefined;
  let stopped = false;

  navigator.permissions?.query({ name: "notifications" }).then((result) => {
    if (!stopped) {
      status = result;
      status.addEventListener("change", callback);
    }
  }, () => {});

  // For browsers that do not report the change themselves.
  window.addEventListener("focus", callback);

  return () => {
    stopped = true;
    status?.removeEventListener("change", callback);
    window.removeEventListener("focus", callback);
  };
}
