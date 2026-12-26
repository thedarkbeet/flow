import type { Backup } from "@/lib/storage/backup";

import { serializeBackup } from "@/lib/storage/backup";

/** Offers the file as a download and returns its name. */
export async function saveBackup(collect: () => Promise<Backup>): Promise<string> {
  const backup = await collect();
  const name = `flow-backup-${toDay(backup.exportedAt)}.json`;

  download(serializeBackup(backup), name);

  return name;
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
