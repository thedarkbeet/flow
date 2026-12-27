import type { ReactNode, Ref, RefObject } from "react";

import { Menu } from "@base-ui/react/menu";
import { Check, Ellipsis, Plus, TriangleAlert } from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { TimerControls } from "@/hooks/use-timer";
import type { Workspace } from "@/lib/workspaces/workspaces";

import { Button } from "@/components/ui/button";
import { findScene } from "@/lib/scenes/catalog";
import { isOpen } from "@/lib/tasks/tasks";
import { cn } from "@/lib/utils";
import { copySettings, EXAMPLES, findName, freeName, HOME, MAX_WORKSPACE_NAME_LENGTH, normalizeName } from "@/lib/workspaces/workspaces";

import type { ToolWindowState } from "./tool-window";

import { saveBackup } from "./save-backup";
import { ToolWindow } from "./tool-window";

const WHY_KEPT = {
  last: "Flow needs at least one workspace",
  session: "Its session is still running",
};

const revealTitle: Ref<HTMLHeadingElement> = element => element?.focus({ preventScroll: true });

/** Its field has the focus already, but the buttons below can be out of sight. */
const reveal: Ref<HTMLFormElement> = element => element?.scrollIntoView({ block: "nearest" });

export type WorkspacesView
  = | { type: "list" }
    | { type: "new" }
    | { type: "delete"; id: string };

type WorkspacesWindowProps = ToolWindowState & {
  controls: TimerControls;
  view: WorkspacesView;
  titleRef: RefObject<HTMLHeadingElement | null>;
  onChangeView: (view: WorkspacesView) => void;
  onOpenWorkspace: (id: string) => void;
  /** A new workspace is open, so the window makes way for it. */
  onCreated: () => void;
};

export function WorkspacesWindow({ controls, view, titleRef, onChangeView, onOpenWorkspace, onCreated, ...state }: WorkspacesWindowProps) {
  const [message, setMessage] = useState("");
  const [chosen, setChosen] = useState(EXAMPLES[0]!);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const formId = useId();
  const { workspaces } = controls;
  // Another tab can delete it first.
  const leaving = view.type === "delete"
    ? workspaces.find(({ id }) => id === view.id)
    : undefined;

  function change(next: WorkspacesView) {
    flushSync(() => {
      setMessage("");

      if (next.type === "new") {
        setChosen(EXAMPLES[0]!);
        setName("");
      }

      onChangeView(next);
    });

    if (next.type === "list") {
      titleRef.current?.focus();
    }
  }

  async function create() {
    if (creating || normalizeName(name) === "" || findName(workspaces, name)) {
      return;
    }

    setCreating(true);

    const created = await controls.createWorkspace(name, chosen.settings, true);

    setCreating(false);

    if (created) {
      setName("");
      setChosen(EXAMPLES[0]!);
      onCreated();
    }
  }

  async function remove(workspace: Workspace) {
    const opened = await controls.deleteWorkspace(workspace.id);

    if (opened === null) {
      return;
    }

    flushSync(() => {
      setMessage(`${workspace.name} was deleted. ${opened} is open.`);
      onChangeView({ type: "list" });
    });
    titleRef.current?.focus();
  }

  const back = {
    label: "All workspaces",
    onClick: () => change({ type: "list" }),
  };
  const shared = {
    ...state,
    titleRef,
    tool: "workspaces" as const,
    name: "workspaces",
    className: "workspaces-window [--tool-width:440px]",
  };

  if (view.type === "new") {
    return (
      <ToolWindow
        {...shared}
        title="New workspace"
        back={back}
        footer={(
          <div className="px-5 pt-2.5 pb-5">
            <Button
              type="submit"
              form={formId}
              className="w-full"
              disabled={creating || normalizeName(name) === "" || findName(workspaces, name) !== undefined}
            >
              Create and open
            </Button>
          </div>
        )}
      >
        <form
          id={formId}
          className="flex flex-col gap-3 px-5 pt-3 pb-1"
          onSubmit={(event) => {
            event.preventDefault();
            void create();
          }}
        >
          <NameField
            label="Name"
            value={name}
            workspaces={creating
              ? []
              : workspaces}
            onChange={setName}
          />
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2 text-[15px]/5.5 font-semibold">Start from</legend>
            {EXAMPLES.map(example => (
              <label
                key={example.name}
                className={cn(
                  "relative flex cursor-pointer items-center gap-3 rounded-md border bg-secondary p-1.5 pr-4 transition-[border-color] duration-140 ease-flow hover:border-border-hover has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                  chosen === example && "border-primary shadow-[0_0_0_1px_var(--primary)] hover:border-primary",
                )}
              >
                <input
                  type="radio"
                  name={`${formId}-example`}
                  checked={chosen === example}
                  className="absolute inset-0 cursor-pointer appearance-none opacity-0"
                  onChange={() => {
                    setChosen(example);

                    // A name that was typed stays.
                    if (name.trim() === "" || (chosen !== EXAMPLES[0] && name === freeName(workspaces, chosen.name))) {
                      setName(example === EXAMPLES[0]
                        ? ""
                        : freeName(workspaces, example.name));
                    }
                  }}
                />
                <ScenePicture sceneId={example.settings.scene ?? HOME.scene} shown={state.shown} />
                <RowText name={example.name} detail={example.detail} />
                {chosen === example && <Check aria-hidden="true" className="size-4.5 shrink-0 text-ring" />}
              </label>
            ))}
          </fieldset>
        </form>
      </ToolWindow>
    );
  }

  if (leaving) {
    const why = controls.whyKept(leaving.id);

    return (
      <ToolWindow
        {...shared}
        title="Delete workspace"
        back={back}
        footer={(
          <div className="flex flex-col gap-2.5 px-5 pt-2.5 pb-5">
            {why && why !== "missing" && <p className="text-[15px]/5.5 text-muted-foreground">{WHY_KEPT[why]}</p>}
            <div className="flex gap-2">
              <Button className="flex-1" onClick={() => change({ type: "list" })}>Keep</Button>
              <Button variant="secondary" className="flex-1" disabled={why !== null} onClick={() => remove(leaving)}>Delete</Button>
            </div>
          </div>
        )}
      >
        <DeleteDetails key={leaving.id} controls={controls} workspace={leaving} />
      </ToolWindow>
    );
  }

  return (
    <ToolWindow {...shared} title="Workspaces">
      <WorkspaceList
        controls={controls}
        shown={state.shown}
        message={message}
        onChangeView={change}
        onAct={() => setMessage("")}
        onOpenWorkspace={onOpenWorkspace}
      />
    </ToolWindow>
  );
}

type WorkspaceListProps = {
  controls: TimerControls;
  shown: boolean;
  message: string;
  onChangeView: (view: WorkspacesView) => void;
  onAct: () => void;
  onOpenWorkspace: (id: string) => void;
};

function WorkspaceList({ controls, shown, message, onChangeView, onAct, onOpenWorkspace }: WorkspaceListProps) {
  const { workspaces, workspace: current } = controls;
  const [editing, setEditing] = useState<{ id: string; type: "rename" | "duplicate" } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const listRef = useRef<HTMLUListElement>(null);

  // A name that was being typed does not wait for the window to open again.
  if (!shown && editing) {
    setEditing(null);
  }

  /** Closes the name field and returns to the menu that opened it. */
  function finish(id: string, result = "") {
    flushSync(() => {
      setEditing(null);
      setAnnouncement(result);
    });
    listRef.current?.querySelector<HTMLElement>(`[data-workspace="${id}"] [data-part="menu"]`)?.focus();
  }

  return (
    <div className="flex flex-col gap-2.5 px-5 pt-3 pb-5">
      <div role="status" className={message ? undefined : "-mb-2.5"}>
        {message && (
          <p className="flex gap-2.5 pb-1 text-[15px]/5.5">
            <Check aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-ring" />
            <span className="min-w-0 wrap-anywhere">{message}</span>
          </p>
        )}
        <span className="sr-only">{announcement}</span>
      </div>
      <Button variant="secondary" className="gap-2 [&_svg]:size-4.5" onClick={() => onChangeView({ type: "new" })}>
        <Plus aria-hidden="true" />
        New workspace
      </Button>
      <ul ref={listRef} className="flex flex-col gap-2.5">
        {workspaces.map((workspace) => {
          const { id, name } = workspace;
          const editingThis = editing?.id === id
            ? editing.type
            : null;

          return (
            <li key={id} data-workspace={id} className="flex flex-col gap-2.5">
              {editingThis === "rename"
                ? (
                    <NameForm
                      label="Workspace name"
                      action="Save"
                      initial={name}
                      workspaces={workspaces}
                      exceptId={id}
                      onCancel={() => finish(id)}
                      onSave={async (next) => {
                        await controls.renameWorkspace(id, next);
                        finish(id, "Renamed");
                      }}
                    />
                  )
                : (
                    <div
                      className={cn(
                        "relative flex items-center rounded-md border bg-secondary pr-0.5 transition-[border-color] duration-140 ease-flow hover:border-border-hover",
                        workspace === current && "border-primary hover:border-primary",
                      )}
                    >
                      <button
                        type="button"
                        aria-current={workspace === current
                          ? "true"
                          : undefined}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-1.5 text-left"
                        onClick={() => {
                          onAct();
                          onOpenWorkspace(id);
                        }}
                      >
                        <ScenePicture sceneId={workspace.scene} shown={shown} />
                        <RowText name={name} {...describeWorkspace(controls, id)} />
                      </button>
                      <WorkspaceActions
                        name={name}
                        why={controls.whyKept(id)}
                        onEdit={(type) => {
                          onAct();
                          setAnnouncement("");
                          setEditing({ id, type });
                        }}
                        onDelete={() => onChangeView({ type: "delete", id })}
                      />
                    </div>
                  )}
              {editingThis === "duplicate" && (
                <NameForm
                  label="Name of the copy"
                  action="Duplicate"
                  hint="Tasks and notes are not copied."
                  initial={freeName(workspaces, name, " copy")}
                  workspaces={workspaces}
                  onCancel={() => finish(id)}
                  onSave={async (next) => {
                    const created = await controls.createWorkspace(next, copySettings(workspace), false);

                    finish(id, created
                      ? `Created ${normalizeName(next)}`
                      : "");
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function describeWorkspace({ timer, countRecords }: TimerControls, id: string) {
  if ((timer.status === "running" || timer.status === "paused") && timer.interval.workspaceId === id) {
    return {
      detail: `${timer.interval.kind === "focus"
        ? "Session"
        : "Break"} ${timer.status}`,
      active: true,
    };
  }

  const { tasks, notes } = countRecords(id);
  const open = tasks.filter(isOpen).length;

  return { detail: `${count(open, "open task")}, ${count(notes, "note").toLowerCase()}` };
}

function count(value: number, name: string): string {
  return `${value || "No"} ${name}${value === 1
    ? ""
    : "s"}`;
}

function RowText({ name, detail, active = false }: { name: string; detail: string; active?: boolean }) {
  return (
    <span className="min-w-0 flex-1 py-0.5">
      <span className="block text-base/6 font-medium wrap-anywhere">{name}</span>
      <span className={cn("block text-[15px]/5.5", active ? "text-ring" : "text-muted-foreground")}>{detail}</span>
    </span>
  );
}

/** Loads once the window has been seen, so that the scene behind it comes first. */
function ScenePicture({ sceneId, shown }: { sceneId: string; shown: boolean }) {
  const { image, fallbackColor } = findScene(sceneId);
  const [seen, setSeen] = useState(shown);
  const [failed, setFailed] = useState<string | null>(null);

  if (shown && !seen) {
    setSeen(true);
  }

  return (
    <span className="relative h-12 w-18 shrink-0 overflow-hidden rounded-sm" style={{ backgroundColor: fallbackColor }}>
      {seen && failed !== image.src && (
        <Image
          fill
          src={image.src}
          alt=""
          sizes="72px"
          draggable={false}
          className="object-cover"
          style={{ objectPosition: image.position }}
          onError={() => setFailed(image.src)}
        />
      )}
    </span>
  );
}

type WorkspaceActionsProps = {
  name: string;
  why: keyof typeof WHY_KEPT | "missing" | null;
  onEdit: (type: "rename" | "duplicate") => void;
  onDelete: () => void;
};

function WorkspaceActions({ name, why, onEdit, onDelete }: WorkspaceActionsProps) {
  const itemClassName = "flex min-h-11 cursor-pointer flex-col justify-center rounded-sm px-3.5 text-[15px] font-medium outline-none select-none data-disabled:cursor-default data-highlighted:bg-accent";

  const acted = useRef(false);

  function renderItem(label: string, action: () => void, detail?: string) {
    return (
      <Menu.Item
        className={itemClassName}
        disabled={detail !== undefined}
        onClick={() => {
          // What the action opens takes the focus.
          acted.current = true;
          flushSync(action);
        }}
      >
        <span className={detail ? "pt-2 opacity-45" : undefined}>{label}</span>
        {detail && <span className="pb-2 leading-5.5 font-normal text-muted-foreground">{detail}</span>}
      </Menu.Item>
    );
  }

  return (
    <Menu.Root
      modal={false}
      onOpenChange={(open) => {
        if (open) {
          acted.current = false;
        }
      }}
    >
      <Menu.Trigger
        render={(
          <Button variant="ghost" size="icon" data-part="menu" aria-label={`Actions for ${name}`}>
            <Ellipsis aria-hidden="true" />
          </Button>
        )}
      />
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} collisionPadding={12} className="z-20">
          <Menu.Popup
            finalFocus={() => !acted.current}
            className="flex max-h-(--available-height) w-55 flex-col overflow-y-auto rounded-[14px] border bg-menu p-1.25 text-foreground shadow-menu outline-none transition-opacity duration-140 ease-flow data-ending-style:opacity-0 data-starting-style:opacity-0"
          >
            {renderItem("Rename", () => onEdit("rename"))}
            {renderItem("Duplicate", () => onEdit("duplicate"))}
            <Menu.Separator className="my-1 h-px shrink-0 bg-border" />
            {renderItem("Delete", onDelete, why && why !== "missing"
              ? WHY_KEPT[why]
              : undefined)}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

type NameFieldProps = {
  label: string;
  value: string;
  workspaces: Workspace[];
  /** The workspace that already has the name. */
  exceptId?: string;
  onChange: (name: string) => void;
};

const startNaming: Ref<HTMLInputElement> = (element) => {
  element?.focus();
  element?.select();
};

function NameField({ label, value, workspaces, exceptId, onChange }: NameFieldProps) {
  const id = useId();
  const taken = findName(workspaces, value, exceptId);

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={startNaming}
        type="text"
        aria-label={label}
        aria-invalid={taken !== undefined}
        aria-describedby={id}
        placeholder={label}
        autoComplete="off"
        enterKeyHint="done"
        maxLength={MAX_WORKSPACE_NAME_LENGTH}
        value={value}
        className="h-12 w-full shrink-0 rounded-md border border-input bg-secondary px-3.5 text-[17px] transition-[border-color] duration-140 ease-flow placeholder:text-muted-foreground placeholder:opacity-100 hover:border-border-hover"
        onChange={event => onChange(event.target.value)}
      />
      <div id={id} role="status" className="empty:hidden">
        {taken && (
          <p className="flex gap-2 text-[15px]/5.5">
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 wrap-anywhere">{`You already have a workspace called ${taken.name}.`}</span>
          </p>
        )}
      </div>
    </div>
  );
}

type NameFormProps = {
  label: string;
  action: string;
  hint?: string;
  initial: string;
  workspaces: Workspace[];
  exceptId?: string;
  onSave: (name: string) => Promise<void>;
  onCancel: () => void;
};

/** Enter saves and Escape cancels, as in a task. */
function NameForm({ label, action, hint, initial, workspaces, exceptId, onSave, onCancel }: NameFormProps) {
  const [name, setName] = useState(initial);
  const [saving, setSaving] = useState(false);
  const blocked = saving || normalizeName(name) === "" || findName(workspaces, name, exceptId) !== undefined;

  return (
    <form
      ref={reveal}
      className="flex scroll-mb-5 flex-col gap-2.5 rounded-md border bg-secondary p-2.5"
      onSubmit={(event) => {
        event.preventDefault();

        if (!blocked) {
          setSaving(true);
          void onSave(name);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      {/* While it is being saved the name is already in the list. */}
      <NameField
        label={label}
        value={name}
        workspaces={saving
          ? []
          : workspaces}
        exceptId={exceptId}
        onChange={setName}
      />
      {hint && <p className="text-[15px]/5.5 text-muted-foreground">{hint}</p>}
      <div className="flex gap-2">
        <Button type="submit" className="h-11 flex-1" disabled={blocked}>{action}</Button>
        <Button variant="secondary" className="h-11" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

type CopyState = { type: "offer" } | { type: "saved"; file: string } | { type: "failed" };

/** What goes away with the workspace, and a last chance to keep a copy. */
function DeleteDetails({ controls, workspace }: { controls: TimerControls; workspace: Workspace }) {
  const [copy, setCopy] = useState<CopyState>({ type: "offer" });
  const { tasks, notes } = controls.countRecords(workspace.id);
  const sessions = controls.timer.focusCounts[workspace.id] ?? 0;
  const archived = tasks.filter(task => task.archivedAt !== null).length;
  const open = tasks.filter(isOpen).length;
  const done = tasks.length - archived - open;
  const empty = tasks.length === 0 && notes === 0;
  const stillCount = sessions === 0
    ? ""
    : ` Its ${sessions} focus session${sessions === 1
      ? " still counts"
      : "s still count"}.`;

  async function save() {
    try {
      setCopy({ type: "saved", file: await saveBackup(controls.collectBackup) });
    }
    catch {
      setCopy({ type: "failed" });
    }
  }

  return (
    <div className="flex flex-col gap-3 px-5 pt-3 pb-1">
      <h3 ref={revealTitle} tabIndex={-1} className="rounded-sm font-semibold wrap-anywhere">{`Delete ${workspace.name}?`}</h3>
      {empty
        ? <Text>{`It has no tasks or notes. Its scene, sound and timer settings are deleted.${stillCount}`}</Text>
        : (
            <>
              <table className="w-full text-base/6 tabular-nums low:hidden">
                <tbody>
                  {([
                    ["Open tasks", open],
                    ["Done tasks", done],
                    ["Archived tasks", archived],
                    ["Notes", notes],
                  ] as const).map(([name, value]) => (
                    <tr key={name} className="border-t *:py-1.5">
                      <th scope="row" className="text-left font-normal">{name}</th>
                      <td className="text-right">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Text className="low:hidden">
                {`They are deleted for good, with the scene, sound and timer settings of ${workspace.name}.${stillCount}`}
              </Text>
              {/* A table would push the copy out of a low window. */}
              <Text className="hidden low:block">
                {`${open} open, ${done} done and ${archived} archived tasks and ${count(notes, "note").toLowerCase()} are deleted for good, with its settings.${stillCount}`}
              </Text>
              <div role="status">
                {copy.type === "offer" && (
                  <>
                    <CopyBox className="low:hidden">
                      <p className="text-[15px]/5.5">Keep a copy? The file holds all of Flow, and restoring it replaces everything.</p>
                      <Button variant="secondary" className="h-11" onClick={save}>Save to file</Button>
                    </CopyBox>
                    <Button variant="secondary" className="hidden h-11 w-full px-3 low:inline-flex" onClick={save}>Save all of Flow to a file first</Button>
                  </>
                )}
                {copy.type === "saved" && (
                  <CopyBox>
                    <p className="flex gap-2.5 text-[15px]/5.5">
                      <Check aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-ring" />
                      <span className="min-w-0 wrap-anywhere">{`Copy saved to your downloads as ${copy.file}`}</span>
                    </p>
                  </CopyBox>
                )}
                {copy.type === "failed" && (
                  <CopyBox>
                    <p className="flex gap-2.5 text-[15px]/5.5">
                      <TriangleAlert aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-muted-foreground" />
                      The copy could not be created. Nothing was deleted.
                    </p>
                    <Button variant="secondary" className="h-11" onClick={save}>Try again</Button>
                  </CopyBox>
                )}
              </div>
            </>
          )}
    </div>
  );
}

function CopyBox({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("flex flex-col gap-2.5 rounded-md border bg-secondary p-3.5", className)}>{children}</div>;
}

function Text({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn("text-[15px]/5.5 wrap-anywhere text-muted-foreground", className)}>{children}</p>;
}
