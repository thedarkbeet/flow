import type { EmbedSnapshot } from "./embed";
import type { MusicLink } from "./music";
import type { PlayerSnapshot } from "./player";

export type MusicProblem = {
  title: string;
  detail: string;
  retry: boolean;
  /** Leads to the same music on the site of its provider. */
  site: { label: string; address: string } | null;
};

/** What went wrong with the chosen source. Null while nothing did. */
export function describeProblem(link: MusicLink | null, own: PlayerSnapshot, embed: EmbedSnapshot): MusicProblem | null {
  if (link === null) {
    return describeFiles(own);
  }

  if (link.kind === "radio") {
    return own.status === "failed" && own.linkId === link.id
      ? {
          title: "The station does not answer",
          detail: "It may be off the air, or the connection is lost.",
          retry: true,
          site: null,
        }
      : null;
  }

  if (embed.linkId !== link.id || (embed.status !== "failed" && embed.status !== "forbidden")) {
    return null;
  }

  const service = link.kind === "youtube"
    ? "YouTube"
    : "Spotify";
  const site = {
    label: link.kind === "youtube"
      ? "Open on YouTube"
      : "Open in Spotify",
    address: link.address,
  };

  return embed.status === "forbidden"
    ? {
        title: `This ${nameItem(link)} plays only on ${service}`,
        detail: "Its owner does not allow it on other sites.",
        retry: false,
        site,
      }
    : {
        title: `${service} does not answer`,
        detail: `Check the connection and that the ${nameItem(link)} is public.`,
        retry: true,
        site,
      };
}

function describeFiles({ status, linkId, files, skipped }: PlayerSnapshot): MusicProblem | null {
  if (files === null || skipped === null) {
    return null;
  }

  return status === "failed" && linkId === null
    ? {
        title: files.count === 1
          ? "This file cannot be played"
          : "These files cannot be played",
        detail: "This browser does not support them, or they are damaged.",
        retry: false,
        site: null,
      }
    : {
        title: `${skipped} was skipped`,
        detail: "This browser cannot play it.",
        retry: false,
        site: null,
      };
}

function nameItem({ kind, address }: MusicLink): string {
  const { pathname, searchParams } = new URL(address);

  return kind === "youtube"
    ? searchParams.has("list")
      ? "playlist"
      : "video"
    : pathname.split("/")[1]!;
}
