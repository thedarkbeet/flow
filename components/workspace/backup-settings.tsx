import type { ReactNode } from "react";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { TimerControls } from "@/hooks/use-timer";
import type { Backup, BackupCounts } from "@/lib/storage/backup";

import { Button } from "@/components/ui/button";
import { countBackup, MAX_BACKUP_BYTES, NewerBackupError, parseBackup, serializeBackup } from "@/lib/storage/backup";

type Step
  = | { type: "start" }
    | { type: "refused"; newer: boolean }
    | { type: "confirm"; backup: Backup; now: BackupCounts }
    | { type: "restored"; counts: BackupCounts }
    | { type: "failed"; retry: () => void; title: string; detail: string };

/** Saves everything to a file and brings it back. */
export function BackupSettings({ controls }: { controls: TimerControls }) {
  const { timer, problem, collectBackup, restoreBackup } = controls;
  const [step, setStep] = useState<Step>({ type: "start" });
  const fileRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const active = timer.status === "running" || timer.status === "paused";
  const unavailable = problem !== null;

  /** The buttons change with every step, so the title takes the focus. */
  function go(next: Step) {
    flushSync(() => setStep(next));
    titleRef.current?.focus({ preventScroll: true });
    titleRef.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }

  const start = () => go({ type: "start" });

  async function save() {
    try {
      const backup = await collectBackup();

      download(serializeBackup(backup), `flow-backup-${toDay(backup.exportedAt)}.json`);
    }
    catch {
      go({
        type: "failed",
        retry: save,
        title: "The backup was not saved",
        detail: "This browser could not read your data. Nothing was changed.",
      });
    }
  }

  async function choose(file: File) {
    let backup: Backup;

    try {
      if (file.size > MAX_BACKUP_BYTES) {
        throw new Error("Too large");
      }

      backup = parseBackup(await file.text());
    }
    catch (error) {
      go({ type: "refused", newer: error instanceof NewerBackupError });
      return;
    }

    await compare(backup);
  }

  async function compare(backup: Backup) {
    try {
      go({
        type: "confirm",
        backup,
        now: countBackup(await collectBackup()),
      });
    }
    catch {
      fail(backup);
    }
  }

  async function restore(backup: Backup) {
    try {
      await restoreBackup(backup);
      go({
        type: "restored",
        counts: countBackup(backup),
      });
    }
    catch {
      fail(backup);
    }
  }

  function fail(backup: Backup) {
    go({
      type: "failed",
      retry: () => void restore(backup),
      title: "The backup was not restored",
      detail: "This browser could not save it. Your data here was not changed.",
    });
  }

  function renderStep(title: string, body: ReactNode, actions: ReactNode) {
    return (
      <>
        <h3 ref={titleRef} tabIndex={-1} className="rounded-sm font-semibold">{title}</h3>
        {body}
        <div className="flex gap-2 pt-1">{actions}</div>
      </>
    );
  }

  return (
    <div className="mt-1 flex scroll-mb-5 flex-col gap-3 border-t pt-4.5">
      {step.type === "start" && renderStep(
        "Backup",
        <Text>{describeStart(active, unavailable)}</Text>,
        <>
          <Button variant="secondary" className="flex-1 px-3" disabled={unavailable} onClick={save}>Save to file</Button>
          <Button variant="secondary" className="flex-1 px-3" disabled={active || unavailable} onClick={() => fileRef.current?.click()}>Restore</Button>
        </>,
      )}
      {step.type === "refused" && renderStep(
        "This file cannot be restored",
        <Text>
          {step.newer
            ? "It was made by a newer version of Flow. Nothing here was changed."
            : "It is not a Flow backup, or it is damaged. Nothing here was changed."}
        </Text>,
        <>
          <Button variant="secondary" className="flex-1 px-3" onClick={() => fileRef.current?.click()}>Choose another file</Button>
          <Button variant="secondary" className="px-4.5" onClick={start}>Close</Button>
        </>,
      )}
      {step.type === "confirm" && renderStep(
        `Restore the backup of ${toDate(step.backup.exportedAt)}?`,
        <>
          <Comparison file={countBackup(step.backup)} now={step.now} />
          <Text>
            {active
              ? "Restoring waits until this session ends."
              : "It replaces everything in this browser. The data that is here now is set aside, not deleted."}
          </Text>
        </>,
        <>
          <Button className="flex-1" disabled={active || unavailable} onClick={() => restore(step.backup)}>Restore</Button>
          <Button variant="secondary" onClick={start}>Cancel</Button>
        </>,
      )}
      {step.type === "restored" && renderStep(
        "Backup restored",
        <Text>{describeCounts(step.counts)}</Text>,
        <Button variant="secondary" className="flex-1" onClick={start}>Close</Button>,
      )}
      {step.type === "failed" && renderStep(
        step.title,
        <Text>{step.detail}</Text>,
        <>
          <Button variant="secondary" className="flex-1 px-3" disabled={active} onClick={step.retry}>Try again</Button>
          <Button variant="secondary" className="flex-1 px-3" onClick={start}>Close</Button>
        </>,
      )}
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        aria-label="Backup file"
        className="hidden"
        onChange={(event) => {
          const [file] = event.target.files ?? [];

          // The same file can be chosen again.
          event.target.value = "";

          if (file) {
            void choose(file);
          }
        }}
      />
    </div>
  );
}

function Text({ children }: { children: ReactNode }) {
  return <p className="text-[15px]/5.5 text-muted-foreground">{children}</p>;
}

function Comparison({ file, now }: { file: BackupCounts; now: BackupCounts }) {
  const rows = [
    ["Tasks", file.tasks, now.tasks],
    ["Notes", file.notes, now.notes],
    ["Focus sessions", file.sessions, now.sessions],
  ] as const;

  return (
    <table className="w-full text-right text-base/6 tabular-nums">
      <thead className="text-[15px] text-muted-foreground *:*:py-1 *:*:font-normal">
        <tr>
          <td />
          <th scope="col">In the file</th>
          <th scope="col" className="pl-5">Here now</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, inFile, here]) => (
          <tr key={name} className="border-t *:py-1.5">
            <th scope="row" className="text-left font-normal">{name}</th>
            <td>{inFile}</td>
            <td>{here}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function describeStart(active: boolean, unavailable: boolean): string {
  if (unavailable) {
    return "Backup waits until Flow can save again.";
  }

  return active
    ? "Restoring waits until this session ends."
    : "Tasks, notes, sessions and settings in one file. It is not encrypted.";
}

function describeCounts({ tasks, notes, sessions }: BackupCounts): string {
  const count = (value: number, name: string) => `${value} ${name}${value === 1
    ? ""
    : "s"}`;

  return `${count(tasks, "task")}, ${count(notes, "note")} and ${count(sessions, "focus session")}.`;
}

function toDate(at: number): string {
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** The local day in a form that sorts by name. */
function toDay(at: number): string {
  return new Date(at).toLocaleDateString("sv-SE");
}

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");

  link.href = url;
  link.download = name;
  link.click();
  // Some browsers start the download a moment later.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
