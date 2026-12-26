import { expect, it } from "vitest";

import { EXAMPLE_LINK } from "@/lib/music/music";
import { SCENES } from "@/lib/scenes/catalog";

import type { Settings } from "./settings";

import { applyPatch, DEFAULT_SETTINGS, mergePatches, patchSounds, toOpenSettings } from "./settings";
import { copySettings, DEFAULT_WORKSPACE_SETTINGS, EXAMPLES, findName, freeName, HOME, isWorkspace, MAX_WORKSPACE_NAME_LENGTH } from "./workspaces";

const study = { ...HOME, id: "s", name: "Study" };

it("offers examples that are valid and name what they set", () => {
  for (const { name, detail, settings } of EXAMPLES) {
    const workspace = {
      ...HOME,
      ...settings,
      name,
    };
    const scene = SCENES.find(({ id }) => id === workspace.scene);

    expect(isWorkspace(workspace)).toBe(true);
    expect(detail).toContain(`${workspace.durations.focus / 60_000} min, ${scene?.name}`);
  }
});

it("compares names without regard to case and spaces", () => {
  expect(findName([HOME, study], "  sTUDY ")).toBe(study);
  expect(findName([HOME, study], "Study", "s")).toBeUndefined();
});

it("finds a free name", () => {
  expect(freeName([HOME], "Study")).toBe("Study");
  expect(freeName([study], "Study")).toBe("Study 2");
  expect(freeName([study], "Study", " copy")).toBe("Study copy");
  expect(freeName([
    study,
    { ...study, name: "study COPY" },
  ], "Study", " copy")).toBe("Study copy 2");
  expect(freeName([], "x".repeat(MAX_WORKSPACE_NAME_LENGTH), " copy")).toHaveLength(MAX_WORKSPACE_NAME_LENGTH);
});

it("copies the surroundings and not the work", () => {
  const copy = copySettings({
    ...study,
    taskId: "t",
    intention: "Read",
    scene: "evening-lake",
  });

  expect({
    ...DEFAULT_WORKSPACE_SETTINGS,
    ...copy,
  }).toEqual({ ...DEFAULT_WORKSPACE_SETTINGS, scene: "evening-lake" });
});

it("merges patches by workspace", () => {
  const merged = mergePatches(
    {
      notify: true,
      workspaces: {
        a: { scene: "one", intention: "x" },
      },
    },
    {
      workspaceId: "b",
      workspaces: {
        a: { scene: "two" },
        b: { scene: "three" },
      },
    },
  );

  expect(merged).toEqual({
    notify: true,
    workspaceId: "b",
    workspaces: {
      a: { scene: "two", intention: "x" },
      b: { scene: "three" },
    },
  });
});

it("ignores a patch for a workspace that is gone", () => {
  expect(applyPatch(DEFAULT_SETTINGS, {
    workspaceId: "gone",
    workspaces: {
      gone: { scene: "evening-lake" },
    },
  })).toEqual(DEFAULT_SETTINGS);
});

it("shares music links and forgets a chosen one that was removed", () => {
  const links = [
    { ...EXAMPLE_LINK, id: "a" },
  ];
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    music: { volume: 40, links },
    workspaces: [
      { ...HOME, musicId: "a" },
      study,
    ],
  };

  expect(toOpenSettings(settings)).toMatchObject({
    musicId: "a",
    music: { volume: 40, links },
  });
  expect(toOpenSettings({ ...settings, workspaceId: "s" }).musicId).toBeNull();
  expect(toOpenSettings({ ...settings, music: DEFAULT_SETTINGS.music }).musicId).toBeNull();
});

it("shares mixes and volume, and keeps the levels apart", () => {
  const levels = { rain: 10 };
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    workspaces: [HOME, study],
  };
  const changed = applyPatch(settings, patchSounds("s", {
    volume: 20,
    levels,
    mixes: [
      { name: "Quiet", levels },
    ],
    mix: "Quiet",
  }));

  expect(toOpenSettings(changed).sounds).toMatchObject({ volume: 20, levels: HOME.levels, mix: null });
  expect(toOpenSettings({ ...changed, workspaceId: "s" }).sounds).toMatchObject({ levels, mix: "Quiet" });

  // The mix was saved again or deleted while another workspace was open.
  for (const mixes of [
    [],
    [
      {
        name: "Quiet",
        levels: { rain: 90 },
      },
    ],
  ]) {
    expect(toOpenSettings({ ...changed, workspaceId: "s", mixes }).sounds).toMatchObject({ levels, mix: null });
  }
});
