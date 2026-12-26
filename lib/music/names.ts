import type { ParsedLink } from "./link";

const ANSWER_MS = 8000;

const SERVICES = {
  youtube: "https://www.youtube.com/oembed?format=json&url=",
  spotify: "https://open.spotify.com/oembed?url=",
};

/** Asks YouTube or Spotify what they call a link. Null if there is no answer. */
export async function readLinkName({ kind, address }: ParsedLink, load: typeof fetch = fetch): Promise<string | null> {
  if (kind === "radio") {
    return null;
  }

  try {
    const response = await load(`${SERVICES[kind]}${encodeURIComponent(address)}`, {
      credentials: "omit",
      signal: AbortSignal.timeout(ANSWER_MS),
    });
    const answer: unknown = response.ok
      ? await response.json()
      : null;

    return typeof answer === "object" && answer !== null && "title" in answer && typeof answer.title === "string"
      ? answer.title
      : null;
  }
  catch {
    return null;
  }
}
