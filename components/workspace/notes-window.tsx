import type { RefObject } from "react";

import { Plus, Trash2, TriangleAlert } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

import type { NoteDraftStore } from "@/hooks/use-note-draft";
import type { TimerControls } from "@/hooks/use-timer";
import type { NoteDraft } from "@/lib/notes/draft";

import { Button } from "@/components/ui/button";
import { describeDate, describeNote, MAX_NOTE_LENGTH, sortNotes } from "@/lib/notes/notes";

import type { ToolWindowState } from "./tool-window";

import { DeleteQuestion } from "./delete-question";
import { ToolWindow } from "./tool-window";

type NotesWindowProps = ToolWindowState & {
  controls: TimerControls;
  draft: NoteDraftStore;
  titleRef: RefObject<HTMLHeadingElement | null>;
  /** A note needs more space than the list. */
  onOpenChange: (open: boolean) => void;
};

export function NotesWindow({ controls, draft, titleRef, onOpenChange, ...state }: NotesWindowProps) {
  const note = useSyncExternalStore(draft.subscribe, draft.get, () => null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  function open(id: string | null) {
    flushSync(() => {
      draft.open(id);
      onOpenChange(true);
    });
    textRef.current?.focus();
  }

  function close(leave: () => void) {
    flushSync(() => {
      leave();
      onOpenChange(false);
    });
    titleRef.current?.focus();
  }

  return (
    <ToolWindow
      tool="notes"
      title="Notes"
      className="[--tool-width:440px]"
      tall={note !== null}
      titleRef={titleRef}
      back={note
        ? {
            label: "All notes",
            onClick: () => close(draft.close),
          }
        : undefined}
      {...state}
    >
      {note
        ? (
            <NoteEditor
              key={note.id}
              textRef={textRef}
              note={note}
              failed={controls.problem !== null}
              onEdit={draft.edit}
              onRetry={async () => {
                await draft.flush();
                await controls.retrySaving();
              }}
              onDelete={() => {
                void controls.changeNote({ type: "delete", id: note.id });
                close(draft.discard);
              }}
            />
          )
        : <NoteList controls={controls} shown={state.shown} onOpen={open} />}
    </ToolWindow>
  );
}

function NoteList({ controls, shown, onOpen }: { controls: TimerControls; shown: boolean; onOpen: (id: string | null) => void }) {
  const notes = sortNotes(controls.notes);
  // The dates are as of the moment when the list was opened.
  const [now, setNow] = useState(() => Date.now());
  const [wasShown, setWasShown] = useState(shown);

  if (shown !== wasShown) {
    setWasShown(shown);
    setNow(Date.now());
  }

  return (
    <div className="flex flex-col gap-2.5 px-5 pt-3 pb-5">
      {notes.length === 0 && (
        <p className="text-[15px]/5.5 text-muted-foreground">Write down anything you want to keep. Notes stay in this browser.</p>
      )}
      <Button variant="secondary" className="gap-2 [&_svg]:size-4.5" onClick={() => onOpen(null)}>
        <Plus aria-hidden="true" />
        New note
      </Button>
      {notes.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {notes.map((note) => {
            const { name, detail } = describeNote(note);

            return (
              <li key={note.id}>
                <Button
                  variant="secondary"
                  className="h-auto w-full flex-col items-stretch px-4 py-2.75 text-left text-[15px]/5.5 font-normal"
                  onClick={() => onOpen(note.id)}
                >
                  <span className="flex gap-3">
                    <span className="min-w-0 flex-1 truncate text-base/6 font-medium">{name}</span>
                    <span className="leading-6 text-muted-foreground">{describeDate(note.updatedAt, Math.max(now, note.updatedAt))}</span>
                  </span>
                  {detail && <span className="truncate text-muted-foreground">{detail}</span>}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

type NoteEditorProps = {
  textRef: RefObject<HTMLTextAreaElement | null>;
  note: NoteDraft;
  failed: boolean;
  onEdit: (text: string) => void;
  onRetry: () => void;
  onDelete: () => void;
};

function NoteEditor({ textRef, note, failed, onEdit, onRetry, onDelete }: NoteEditorProps) {
  const [deleting, setDeleting] = useState(false);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const blank = note.text.trim() === "";

  return (
    <div className="flex flex-col gap-1.5 px-5 pt-3 pb-3 max-sm:pb-4">
      <textarea
        ref={textRef}
        aria-label="Note"
        placeholder="Start writing"
        maxLength={MAX_NOTE_LENGTH}
        value={note.text}
        className="note-text w-full shrink-0 resize-none rounded-md border border-input bg-secondary px-4 py-3.5 text-base/6 transition-[border-color] duration-140 ease-flow placeholder:text-muted-foreground placeholder:opacity-100 hover:border-border-hover"
        onChange={event => onEdit(event.target.value)}
      />
      {note.conflict && (
        <div role="status" className="flex gap-2.5 pt-2 text-[15px]/5.5">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-muted-foreground" />
          This note also changed in another tab. That version is now a separate note.
        </div>
      )}
      {deleting
        ? (
            <div className="py-2">
              <DeleteQuestion
                title="Delete this note?"
                onDelete={onDelete}
                onKeep={() => {
                  flushSync(() => setDeleting(false));
                  deleteButtonRef.current?.focus();
                }}
              />
            </div>
          )
        : (
            <div className="-mr-2 flex min-h-11 items-center">
              <SavingState note={note} failed={failed} />
              {failed && !blank && <Button variant="ghost" size="quiet" className="text-ring" onClick={onRetry}>Try again</Button>}
              <Button
                ref={deleteButtonRef}
                variant="ghost"
                size="icon"
                aria-label="Delete note"
                onClick={() => blank
                  ? onDelete()
                  : setDeleting(true)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
          )}
    </div>
  );
}

function SavingState({ note, failed }: { note: NoteDraft; failed: boolean }) {
  if (failed && note.text.trim() !== "") {
    return (
      <p role="status" className="flex flex-1 items-center gap-2 text-[15px]/6">
        <TriangleAlert aria-hidden="true" className="size-4.5 text-muted-foreground" />
        Not saved
      </p>
    );
  }

  return (
    <p className="flex-1 text-[15px]/6 text-muted-foreground">
      {note.dirty && "Saving…"}
      {!note.dirty && note.text.trim() !== "" && "Saved"}
    </p>
  );
}
