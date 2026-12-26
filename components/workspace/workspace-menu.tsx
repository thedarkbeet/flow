import type { Ref, RefObject } from "react";

import { Menu } from "@base-ui/react/menu";
import { Check, ChevronUp } from "lucide-react";
import { useRef } from "react";

import type { TimerControls } from "@/hooks/use-timer";

import { Button } from "@/components/ui/button";

const itemClassName = "flex h-11 shrink-0 cursor-pointer items-center rounded-sm px-3.5 text-[15px] font-medium outline-none select-none data-highlighted:bg-accent";

type WorkspaceMenuProps = {
  ref: Ref<HTMLButtonElement>;
  controls: TimerControls;
  dockRef: RefObject<HTMLElement | null>;
  onCreate: () => void;
  onManage: () => void;
};

/** The name of the open workspace. It leads to all the others. */
export function WorkspaceMenu({ ref, controls, dockRef, onCreate, onManage }: WorkspaceMenuProps) {
  const { loading, timer, workspace, workspaces, openWorkspace } = controls;
  const acted = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);

  function renderAction(label: string, action: () => void) {
    return (
      <Menu.Item
        className={itemClassName}
        onClick={() => {
          acted.current = true;
          action();
        }}
      >
        {label}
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
      // In a long list the open workspace can be out of sight.
      onOpenChangeComplete={open => open && listRef.current?.querySelector("[aria-checked=true]")?.scrollIntoView({ block: "nearest" })}
    >
      <Menu.Trigger
        disabled={loading}
        render={(
          <Button
            ref={ref}
            variant="ghost"
            size="dock"
            aria-label={`Workspace: ${workspace.name}`}
            className="dock-name min-w-0 justify-between gap-2 font-semibold max-sm:justify-start data-disabled:opacity-100 data-popup-open:bg-secondary"
          >
            {/* Until the data is read the name is not known. */}
            <span className={loading ? "invisible" : "truncate"}>{workspace.name}</span>
            <ChevronUp aria-hidden="true" className="size-4 text-muted-foreground" />
          </Button>
        )}
      />
      <Menu.Portal>
        <Menu.Positioner anchor={dockRef} side="top" align="start" sideOffset={8} collisionPadding={12} collisionAvoidance={{ side: "none", align: "shift" }} className="z-20">
          <Menu.Popup
            // An action opens a window, which takes the focus.
            finalFocus={() => !acted.current}
            className="flex max-h-(--available-height) w-65 flex-col rounded-[14px] border bg-menu p-1.25 text-foreground shadow-menu outline-none transition-opacity duration-140 ease-flow max-sm:w-(--anchor-width) data-ending-style:opacity-0 data-starting-style:opacity-0"
          >
            <Menu.RadioGroup
              ref={listRef}
              value={workspace.id}
              aria-label="Workspaces"
              className="flex min-h-11 flex-col overflow-y-auto"
              onValueChange={id => void openWorkspace(id)}
            >
              {workspaces.map(({ id, name }) => (
                <Menu.RadioItem key={id} value={id} closeOnClick className={`${itemClassName} gap-3`}>
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  {(timer.status === "running" || timer.status === "paused") && timer.interval.workspaceId === id && (
                    <span className="font-normal text-ring">
                      {timer.interval.kind === "focus"
                        ? "In session"
                        : "On break"}
                    </span>
                  )}
                  <span className="size-4.5 text-ring">
                    <Menu.RadioItemIndicator>
                      <Check aria-hidden="true" className="size-4.5" />
                    </Menu.RadioItemIndicator>
                  </span>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
            <Menu.Separator className="my-1 h-px shrink-0 bg-border" />
            {renderAction("New workspace", onCreate)}
            {renderAction("Manage workspaces", onManage)}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
