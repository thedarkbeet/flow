import type { ReactNode, RefObject } from "react";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { TimerControls } from "@/hooks/use-timer";

import { Button } from "@/components/ui/button";
import { isOpen, MAX_TITLE_LENGTH, suggestTasks } from "@/lib/tasks/tasks";

const fieldClassName = "h-12 w-full shrink-0 rounded-md border border-input bg-secondary px-3.5 text-[17px] transition-[background-color,border-color,color] duration-140 ease-flow placeholder:text-muted-foreground placeholder:opacity-100 hover:border-border-hover";

type TimerTaskProps = {
  controls: TimerControls;
  focusMode: boolean;
  onGoBack: () => void;
};

/** The task that the timer is for: a field before a session, and plain text during it. */
export function TimerTask({ controls, focusMode, onGoBack }: TimerTaskProps) {
  const { timer, settings, owner, elsewhere, currentTask: task, readOnly } = controls;
  const inFocusSession = timer.status !== "idle" && timer.interval.kind === "focus";
  const inputRef = useRef<HTMLInputElement>(null);

  if (readOnly) {
    const title = task?.title ?? (inFocusSession
      ? ""
      : settings.intention.trim());

    return title === ""
      ? null
      : (
          <TaskTitle
            title={title}
            detail={elsewhere
              ? `In ${owner.name}`
              : undefined}
          />
        );
  }

  if (inFocusSession) {
    const markDone = task && timer.status === "completed" && isOpen(task) && (
      <Button
        variant="ghost"
        size="quiet"
        className="-mr-3 text-ring"
        onClick={() => controls.changeTask({ type: "send", id: task.id, column: "done" })}
      >
        Mark done
      </Button>
    );
    const goBack = elsewhere && timer.status !== "completed" && (
      <div data-shown={!focusMode} className="presence">
        <Button variant="ghost" size="quiet" className="-mr-3 text-ring" aria-label={`Go back to ${owner.name}`} onClick={onGoBack}>
          Go back
        </Button>
      </div>
    );

    if (task) {
      return (
        <TaskTitle
          title={task.title}
          detail={elsewhere
            ? `In ${owner.name}`
            : undefined}
        >
          {goBack || markDone}
        </TaskTitle>
      );
    }

    // A deleted task leaves nothing to show, but the session still belongs to it.
    const name = timer.interval.taskId === undefined && <SessionName onName={controls.nameSession} />;

    return elsewhere
      ? (
          <div className="flex flex-col gap-1">
            {name}
            <div className="flex min-h-11 items-center gap-2">
              <p className="min-w-0 flex-1 truncate text-[15px]/5.5 text-muted-foreground">{`In ${owner.name}`}</p>
              {goBack}
            </div>
          </div>
        )
      : name || null;
  }

  if (task) {
    return (
      <TaskTitle title={task.title}>
        <Button
          variant="ghost"
          size="quiet"
          className="-mr-3 text-ring"
          onClick={() => {
            flushSync(() => void controls.chooseTask(null));
            inputRef.current?.focus();
          }}
        >
          Change
        </Button>
      </TaskTitle>
    );
  }

  return <TaskField ref={inputRef} controls={controls} />;
}

function TaskTitle({ title, detail, children }: { title: string; detail?: string; children?: ReactNode }) {
  return (
    <div className={children ? "flex min-h-12 items-center gap-2 short:-my-1 short:min-h-11" : undefined}>
      <div className="min-w-0 flex-1">
        <p className="text-[19px]/6.75 font-medium wrap-anywhere">{title}</p>
        {detail && <p className="truncate text-[15px]/5.5 text-muted-foreground">{detail}</p>}
      </div>
      {children}
    </div>
  );
}

/** Nothing is chosen in advance, so Enter keeps the typed text. */
function TaskField({ ref, controls }: { ref: RefObject<HTMLInputElement | null>; controls: TimerControls }) {
  const { settings: { intention }, tasks } = controls;
  const [open, setOpen] = useState(false);
  const suggestions = suggestTasks(tasks, intention);
  const shown = open && suggestions.length > 0;

  // After Change the field has focus before it can report it.
  useEffect(() => {
    if (document.activeElement === ref.current) {
      setOpen(true);
    }
  }, [ref]);

  return (
    <Autocomplete.Root
      items={suggestions}
      filter={null}
      value={intention}
      itemToStringValue={task => task.title}
      open={shown}
      openOnInputClick
      onOpenChange={setOpen}
      onValueChange={(value, { reason }) => {
        if (reason !== "item-press") {
          void controls.setIntention(value);
        }
      }}
    >
      <Autocomplete.Input
        ref={ref}
        aria-label="Task"
        placeholder="What are you working on?"
        maxLength={MAX_TITLE_LENGTH}
        className={fieldClassName}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            setOpen(false);
          }
        }}
      />
      {/* Without Autocomplete.Popup a closed list would stay on the page. */}
      {shown && (
        <Autocomplete.Portal>
          <Autocomplete.Positioner sideOffset={6} className="z-20">
            {/* Not Autocomplete.Popup: it hides Start and everything else from screen readers while the list is open. */}
            <div className="w-(--anchor-width) rounded-[14px] border bg-menu p-1.25 text-foreground max-sm:p-0.5 shadow-[0_2px_10px_rgba(2,5,12,0.3)]">
              <Autocomplete.List aria-label="Open tasks">
                {(task: typeof suggestions[number]) => (
                  <Autocomplete.Item
                    key={task.id}
                    value={task}
                    className="cursor-pointer truncate rounded-sm px-3.5 py-2.5 text-base/6 outline-none select-none data-highlighted:bg-accent"
                    onClick={() => void controls.chooseTask(task.id)}
                  >
                    {task.title}
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </div>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      )}
    </Autocomplete.Root>
  );
}

/** Names a session that was started without a task. */
function SessionName({ onName }: { onName: (title: string) => void }) {
  const [draft, setDraft] = useState("");

  return (
    <input
      type="text"
      aria-label="Task"
      placeholder="Add an intention"
      autoComplete="off"
      maxLength={MAX_TITLE_LENGTH}
      value={draft}
      className={fieldClassName}
      onChange={event => setDraft(event.target.value)}
      // The field turns into text, so it waits until typing is finished.
      onBlur={() => onName(draft)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
          // Focus moves to the primary button, which would take the same key as a click.
          event.preventDefault();
          onName(draft);
        }
      }}
    />
  );
}
