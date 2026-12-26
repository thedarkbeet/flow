export type LinkKind = "radio" | "youtube" | "spotify";

/** What an address leads to. The address is in one form, so that the same link is found again. */
export type ParsedLink = { kind: LinkKind; address: string };

export const MAX_ADDRESS_LENGTH = 2000;

const YOUTUBE_HOSTS = [
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "www.youtube-nocookie.com",
  "youtu.be",
];
const YOUTUBE_ID = /^[\w-]{11}$/;
const YOUTUBE_LIST = /^[\w-]{12,64}$/;

/** Lists that YouTube makes for one person. They cannot be embedded. */
const PERSONAL_LIST = /^RD|^UL/;

const SPOTIFY_HOST = "open.spotify.com";
const SPOTIFY_TYPES = [
  "playlist",
  "album",
  "track",
  "artist",
  "show",
  "episode",
];
const SPOTIFY_ID = /^[a-z\d]{22}$/i;

/** Files that only list other addresses, and streams that most browsers cannot play. */
const NOT_SOUND = /\.(?:m3u8?|pls|xspf|asx)$/i;

/** Reads what a person pasted. Null means that Flow cannot play it. */
export function parseLink(text: string): ParsedLink | null {
  const trimmed = text.trim();

  if (trimmed === "" || trimmed.length > MAX_ADDRESS_LENGTH) {
    return null;
  }

  if (trimmed.startsWith("spotify:")) {
    return parseSpotify(trimmed.split(":").slice(1));
  }

  const url = parseUrl(trimmed);

  // An address with a password would end up in the backup.
  if (!url || url.username !== "" || url.password !== "") {
    return null;
  }

  if (YOUTUBE_HOSTS.includes(url.hostname)) {
    return parseYouTube(url);
  }

  if (url.hostname === SPOTIFY_HOST) {
    const parts = url.pathname.split("/").filter(Boolean);

    return parseSpotify(parts[0]?.startsWith("intl-")
      ? parts.slice(1)
      : parts);
  }

  return url.protocol === "https:" && !NOT_SOUND.test(url.pathname)
    ? { kind: "radio", address: url.href }
    : null;
}

function parseUrl(text: string): URL | null {
  try {
    // An address is often copied without its beginning.
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text)
      ? text
      : `https://${text}`);

    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".")
      ? url
      : null;
  }
  catch {
    return null;
  }
}

function parseYouTube({ hostname, pathname, searchParams }: URL): ParsedLink | null {
  const [first, second] = pathname.split("/").filter(Boolean);
  const list = searchParams.get("list");
  const video = hostname === "youtu.be"
    ? first
    : ["live", "shorts", "embed"].includes(first ?? "")
        ? second
        : first === "watch"
          ? searchParams.get("v")
          : null;

  const query = new URLSearchParams();

  if (video && YOUTUBE_ID.test(video)) {
    query.set("v", video);
  }

  if (list && YOUTUBE_LIST.test(list) && !PERSONAL_LIST.test(list)) {
    query.set("list", list);
  }

  if (query.size === 0) {
    return null;
  }

  return {
    kind: "youtube",
    address: `https://www.youtube.com/${query.has("v")
      ? "watch"
      : "playlist"}?${query}`,
  };
}

function parseSpotify([type, id]: string[]): ParsedLink | null {
  return type && id && SPOTIFY_TYPES.includes(type) && SPOTIFY_ID.test(id)
    ? { kind: "spotify", address: `https://${SPOTIFY_HOST}/${type}/${id}` }
    : null;
}

/** An address is stored only in the form that parseLink gives it. */
export function isParsedLink({ kind, address }: { kind: unknown; address: unknown }): boolean {
  if (typeof address !== "string") {
    return false;
  }

  const parsed = parseLink(address);

  return parsed?.kind === kind && parsed?.address === address;
}

/** The second line of a saved link. */
export function describeLink({ kind, address }: ParsedLink): string {
  if (kind === "radio") {
    return "Radio";
  }

  const { pathname, searchParams } = new URL(address);

  return kind === "youtube"
    ? searchParams.has("list")
      ? "YouTube playlist"
      : "YouTube video"
    : `Spotify ${pathname.split("/")[1]}`;
}
