import { Button } from "@/components/ui/button";

import { Notice } from "./notice";

type SceneNoticeProps = {
  name: string;
  onRetry: () => void;
  /** Missing in a tab that does not offer Scene. */
  onChoose?: () => void;
  onHide: () => void;
};

export function SceneNotice({ name, onRetry, onChoose, onHide }: SceneNoticeProps) {
  return (
    <Notice
      title={`${name} did not load`}
      actions={(
        <>
          <Button variant="secondary" onClick={onRetry}>Try again</Button>
          {onChoose && <Button variant="secondary" onClick={onChoose}>Choose a scene</Button>}
        </>
      )}
      onHide={onHide}
    >
      The timer works as usual. Check your connection, or pick another scene.
    </Notice>
  );
}
