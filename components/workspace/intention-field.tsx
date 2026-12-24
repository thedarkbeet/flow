import { useState } from "react";

// Long enough for a sentence, and a bound for what gets stored.
const MAX_LENGTH = 200;

const fieldClassName = "h-12 w-full shrink-0 rounded-md border border-input bg-secondary px-3.5 text-[17px] transition-[background-color,border-color,color] duration-140 ease-flow placeholder:text-muted-foreground placeholder:opacity-100 hover:border-border-hover";

type IntentionProps = {
  intention: string;
  onChange: (intention: string) => void;
};

export function IntentionField({ intention, onChange }: IntentionProps) {
  return (
    <input
      type="text"
      aria-label="Intention"
      placeholder="What are you working on?"
      autoComplete="off"
      maxLength={MAX_LENGTH}
      value={intention}
      className={fieldClassName}
      onChange={event => onChange(event.target.value)}
    />
  );
}

/** Plain text during a session. If there is none yet, it can still be added. */
export function SessionIntention({ intention, onChange }: IntentionProps) {
  const [draft, setDraft] = useState("");

  if (intention.trim() !== "") {
    return <p className="text-[19px]/6.75 font-medium wrap-anywhere">{intention}</p>;
  }

  return (
    <input
      type="text"
      aria-label="Intention"
      placeholder="Add an intention"
      autoComplete="off"
      maxLength={MAX_LENGTH}
      value={draft}
      className={fieldClassName}
      onChange={event => setDraft(event.target.value)}
      // The field turns into text, so it waits until typing is finished.
      onBlur={() => onChange(draft)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
          // Focus moves to the primary button, which would take the same key as a click.
          event.preventDefault();
          onChange(draft);
        }
      }}
    />
  );
}
