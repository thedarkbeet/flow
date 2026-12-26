import type { LinkKind, ParsedLink } from "./link";

import { isParsedLink } from "./link";

export const MAX_LINK_NAME_LENGTH = 100;
export const MAX_LINKS = 200;

export type MusicLink = ParsedLink & {
  id: string;
  name: string;
};

/** Shared by all workspaces. Each of them remembers the ID of the link that it uses. */
export type MusicSettings = {
  volume: number;
  /** In the order in which they were added. Every address is there once. */
  links: MusicLink[];
};

export const DEFAULT_MUSIC: MusicSettings = { volume: 60, links: [] };

/** Offered while there are no links. Its site publishes this address for players. */
export const EXAMPLE_LINK: ParsedLink & { name: string } = {
  kind: "radio",
  address: "https://radio.stereoscenic.com/asp-h",
  name: "Ambient Sleeping Pill",
};

/** Files are not saved, so they are a source without a link. */
export type SourceKind = LinkKind | "files";

export type Capabilities = {
  /** Flow plays the sound itself and sets its volume. Otherwise the provider's own player does. */
  own: boolean;
  /** Has a previous and a next item that Flow can choose. */
  skips: boolean;
  /** The player has to stay in sight, so playback pauses when it leaves the screen. */
  needsSight: boolean;
  /** Playback also pauses when the browser tab is hidden. */
  needsTab: boolean;
};

/** What the rules of each provider allow is recorded in docs/SECURITY.md. */
export const CAPABILITIES: Record<SourceKind, Capabilities> = {
  radio: {
    own: true,
    skips: false,
    needsSight: false,
    needsTab: false,
  },
  files: {
    own: true,
    skips: true,
    needsSight: false,
    needsTab: false,
  },
  youtube: {
    own: false,
    skips: false,
    needsSight: true,
    needsTab: true,
  },
  spotify: {
    own: false,
    skips: false,
    needsSight: true,
    needsTab: false,
  },
};

export function findLink({ links }: MusicSettings, id: string | null): MusicLink | undefined {
  return links.find(link => link.id === id);
}

/** A link that is already there is not added again, so the result says which one to choose. */
export function addLink(music: MusicSettings, { kind, address, name, id }: MusicLink): { music: MusicSettings; id: string | null } {
  const existing = music.links.find(link => link.address === address);

  if (existing) {
    return { music, id: existing.id };
  }

  const link = {
    id,
    kind,
    address,
    name: normalizeLinkName(name) || new URL(address).hostname,
  };

  return music.links.length < MAX_LINKS
    ? {
        music: {
          ...music,
          links: [...music.links, link],
        },
        id,
      }
    : { music, id: null };
}

/** A late name does not replace one that the link has got since. */
export function renameLink(music: MusicSettings, id: string, from: string, name: string): MusicSettings {
  const next = normalizeLinkName(name);

  return {
    ...music,
    links: music.links.map(link => link.id === id && link.name === from && next !== ""
      ? { ...link, name: next }
      : link),
  };
}

export function removeLink(music: MusicSettings, id: string): MusicSettings {
  return {
    ...music,
    links: music.links.filter(link => link.id !== id),
  };
}

/** A name is one line. */
export function normalizeLinkName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, MAX_LINK_NAME_LENGTH).trim();
}

export function isMusicSettings(value: unknown): value is MusicSettings {
  return isRecord(value)
    && Number.isInteger(value.volume)
    && (value.volume as number) >= 0
    && (value.volume as number) <= 100
    && Array.isArray(value.links)
    && value.links.length <= MAX_LINKS
    && value.links.every(isMusicLink)
    && isUnique(value.links.map(({ id }) => id))
    && isUnique(value.links.map(({ address }) => address));
}

function isMusicLink(value: unknown): value is MusicLink {
  return isRecord(value)
    && typeof value.id === "string"
    && value.id !== ""
    && value.id.length <= 64
    && typeof value.name === "string"
    && value.name.trim() !== ""
    && value.name.length <= MAX_LINK_NAME_LENGTH
    && isParsedLink({ kind: value.kind, address: value.address });
}

function isUnique(values: string[]): boolean {
  return new Set(values).size === values.length;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
