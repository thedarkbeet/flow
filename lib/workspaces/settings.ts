import type { Mix, SoundSettings } from "@/lib/audio/mix";
import type { MusicSettings } from "@/lib/music/music";

import { DEFAULT_SOUNDS, findMix, sameLevels } from "@/lib/audio/mix";
import { DEFAULT_MUSIC, findLink } from "@/lib/music/music";

import type { Workspace, WorkspaceSettings } from "./workspaces";

import { HOME } from "./workspaces";

export type SharedSettings = {
  /** The open workspace, the same one in every tab. */
  workspaceId: string;
  notify: boolean;
  volume: number;
  mixes: Mix[];
  music: MusicSettings;
};

export type Settings = SharedSettings & {
  /** Never empty, in the order in which they were created. */
  workspaces: Workspace[];
};

/** Changes to a workspace name it, so a late one cannot land in the workspace opened since. */
export type SettingsPatch = Partial<SharedSettings> & {
  workspaces?: Record<string, Partial<WorkspaceSettings>>;
};

/** The open workspace together with what all of them share. */
export type OpenSettings = WorkspaceSettings & {
  notify: boolean;
  sounds: SoundSettings;
  music: MusicSettings;
};

export const DEFAULT_SETTINGS: Settings = {
  workspaceId: HOME.id,
  notify: false,
  volume: DEFAULT_SOUNDS.volume,
  mixes: DEFAULT_SOUNDS.mixes,
  music: DEFAULT_MUSIC,
  workspaces: [HOME],
};

export function findWorkspace({ workspaces }: Settings, id: string | undefined): Workspace | undefined {
  return workspaces.find(workspace => workspace.id === id);
}

export function openWorkspace(settings: Settings): Workspace {
  return findWorkspace(settings, settings.workspaceId) ?? settings.workspaces[0]!;
}

/** Leaves out what belongs to a workspace that another tab has deleted. */
export function applyPatch(settings: Settings, { workspaces: patches = {}, workspaceId, ...shared }: SettingsPatch): Settings {
  return {
    ...settings,
    ...shared,
    workspaceId: findWorkspace(settings, workspaceId)?.id ?? settings.workspaceId,
    workspaces: settings.workspaces.map(workspace => patches[workspace.id]
      ? {
          ...workspace,
          ...patches[workspace.id],
        }
      : workspace),
  };
}

export function mergePatches(first: SettingsPatch, second: SettingsPatch): SettingsPatch {
  if (!first.workspaces || !second.workspaces) {
    return {
      ...first,
      ...second,
    };
  }

  const workspaces = { ...first.workspaces };

  for (const [id, patch] of Object.entries(second.workspaces)) {
    workspaces[id] = {
      ...workspaces[id],
      ...patch,
    };
  }

  return {
    ...first,
    ...second,
    workspaces,
  };
}

export function toOpenSettings(settings: Settings): OpenSettings {
  const { id, name, levels, mix, musicId, ...workspace } = openWorkspace(settings);
  const { notify, volume, mixes, music } = settings;
  const sounds = { volume, levels, mixes, mix };
  const saved = mix === null
    ? undefined
    : findMix(sounds, mix);

  return {
    ...workspace,
    levels,
    mix,
    // The link may have been removed from another workspace.
    musicId: findLink(music, musicId)?.id ?? null,
    notify,
    music,
    // From another workspace the mix may have been deleted or saved with other levels.
    sounds: {
      ...sounds,
      mix: saved && sameLevels(saved.levels, levels)
        ? saved.name
        : null,
    },
  };
}

/** The other way round: what a change in the Sounds window means for the settings. */
export function patchSounds(workspaceId: string, { volume, mixes, levels, mix }: SoundSettings): SettingsPatch {
  return {
    volume,
    mixes,
    workspaces: {
      [workspaceId]: { levels, mix },
    },
  };
}
