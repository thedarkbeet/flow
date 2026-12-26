import type { Ref } from "react";

import { useId } from "react";

import { Button } from "@/components/ui/button";

type DeleteQuestionProps = {
  title: string;
  detail?: string;
  onKeep: () => void;
  onDelete: () => void;
};

const reveal: Ref<HTMLDivElement> = (element) => {
  element?.querySelector("button")?.focus({ preventScroll: true });
  element?.scrollIntoView({ block: "nearest" });
};

/** Takes the place of what it is about. Escape keeps it. */
export function DeleteQuestion({ title, detail, onKeep, onDelete }: DeleteQuestionProps) {
  const id = useId();

  return (
    <div
      ref={reveal}
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={detail && `${id}-detail`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          onKeep();
        }
      }}
    >
      <p id={`${id}-title`} className="font-medium wrap-anywhere">{title}</p>
      {detail && <p id={`${id}-detail`} className="mt-0.5 text-[15px]/5.5 text-muted-foreground">{detail}</p>}
      <div className="mt-3 flex gap-2">
        <Button className="h-11 flex-1" onClick={onKeep}>Keep</Button>
        <Button variant="secondary" className="h-11 flex-1" onClick={onDelete}>Delete</Button>
      </div>
    </div>
  );
}
