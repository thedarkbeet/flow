"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { SceneBackdrop } from "@/components/scenes/scene-backdrop";
import { WeatherCanvas } from "@/components/scenes/weather-canvas";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useMusic } from "@/hooks/use-music";
import { useNoteDraft } from "@/hooks/use-note-draft";
import { useOverlap } from "@/hooks/use-overlap";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useSounds } from "@/hooks/use-sounds";
import { useTimer } from "@/hooks/use-timer";
import { useZenControls } from "@/hooks/use-zen-controls";
import { SOUNDS } from "@/lib/audio/catalog";
import { findScene } from "@/lib/scenes/catalog";
import { remainingMs } from "@/lib/timer/timer";
import { cn } from "@/lib/utils";

import type { Tool } from "./dock";
import type { SoundsPage } from "./sounds-window";
import type { WorkspacesView } from "./workspaces-window";

import { Dock } from "./dock";
import { NotesWindow } from "./notes-window";
import { SAVING_PROBLEM_TITLES, SavingNotice } from "./saving-notice";
import { SceneNotice } from "./scene-notice";
import { SceneWindow } from "./scene-window";
import { SoundsWindow } from "./sounds-window";
import { TasksWindow } from "./tasks-window";
import { TimerStatus } from "./timer-status";
import { TimerWindow } from "./timer-window";
import { windowSurface } from "./window";
import { WorkspacesWindow } from "./workspaces-window";
import { ZenControls } from "./zen-controls";

type Mode = "workspace" | "focus" | "zen";

/** Below this width one panel shows at a time, and a tool is a sheet over the dock. */
const PHONE = "(width < 40rem)";

/** On a lower phone the open timer leaves too little room for a list. */
const LOW_PHONE = "(width < 40rem) and (height < 700px)";

export function Workspace() {
  const controls = useTimer();
  const { loading, timer, settings, workspace, problem, readOnly } = controls;
  const scene = findScene(settings.scene);
  const reducedMotion = useReducedMotion();
  const phone = useMediaQuery(PHONE);
  const sounds = useSounds(settings.sounds, !readOnly);
  const music = useMusic(controls);
  const noteDraft = useNoteDraft(controls);

  const [mode, setMode] = useState<Mode>("workspace");
  const [timerHidden, setTimerHidden] = useState(false);
  const [timerCollapsed, setTimerCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [noticeHidden, setNoticeHidden] = useState(false);
  const [tool, setTool] = useState<Tool | null>(null);
  const [workspacesView, setWorkspacesView] = useState<WorkspacesView>({ type: "list" });
  const [shownId, setShownId] = useState<string | null>(null);
  const [sceneOpened, setSceneOpened] = useState(false);
  const [soundsPage, setSoundsPage] = useState<SoundsPage>("ambient");
  /** The player of YouTube or Spotify was taken into Focus. */
  const [playerInFocus, setPlayerInFocus] = useState(false);
  const [playerWasOpen, setPlayerWasOpen] = useState(false);
  const [toolCollapsed, setToolCollapsed] = useState(false);
  const [sceneAttempt, setSceneAttempt] = useState(0);
  const [failedSceneId, setFailedSceneId] = useState<string | null>(null);
  const [sceneNoticeHidden, setSceneNoticeHidden] = useState(false);

  // In a small window the timer and the open tool can cover each other. The one
  // that was opened first then shows collapsed until the other one closes.
  const [squeezed, setSqueezed] = useState<"timer" | "tool" | null>(null);
  const openedLast = useRef<"timer" | "tool">("timer");

  const sceneRef = useRef<HTMLElement>(null);
  const timerWindowRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const tasksWindowRef = useRef<HTMLElement>(null);
  const notesWindowRef = useRef<HTMLElement>(null);
  const sceneWindowRef = useRef<HTMLElement>(null);
  const workspacesWindowRef = useRef<HTMLElement>(null);
  const soundsWindowRef = useRef<HTMLElement>(null);
  const zenControlsRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const tasksTitleRef = useRef<HTMLHeadingElement>(null);
  const notesTitleRef = useRef<HTMLHeadingElement>(null);
  const sceneTitleRef = useRef<HTMLHeadingElement>(null);
  const workspacesTitleRef = useRef<HTMLHeadingElement>(null);
  const soundsTitleRef = useRef<HTMLHeadingElement>(null);
  const workspaceButtonRef = useRef<HTMLButtonElement>(null);
  const tasksButtonRef = useRef<HTMLButtonElement>(null);
  const notesButtonRef = useRef<HTMLButtonElement>(null);
  const sceneButtonRef = useRef<HTMLButtonElement>(null);
  const soundsButtonRef = useRef<HTMLButtonElement>(null);
  const zenButtonRef = useRef<HTMLButtonElement>(null);
  const collapseButtonRef = useRef<HTMLButtonElement>(null);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const resetButtonRef = useRef<HTMLButtonElement>(null);
  const keepButtonRef = useRef<HTMLButtonElement>(null);
  const noticeTitleRef = useRef<HTMLHeadingElement>(null);
  const notSavedRef = useRef<HTMLButtonElement>(null);
  const timerButtonRef = useRef<HTMLButtonElement>(null);
  const focusButtonRef = useRef<HTMLButtonElement>(null);
  const exitButtonRef = useRef<HTMLButtonElement>(null);

  // The question belongs to one session and goes away when that session ends.
  const confirmingReset = !readOnly
    && (timer.status === "running" || timer.status === "paused")
    && timer.interval.id === resettingId;
  const focusMode = mode === "focus";
  const zen = mode === "zen";
  const timerShown = focusMode || (mode === "workspace" && !timerHidden);
  const toolShown = mode === "workspace" && tool !== null && !readOnly;
  const tasksShown = toolShown && tool === "tasks";
  const notesShown = toolShown && tool === "notes";
  const sceneShown = toolShown && tool === "scene";
  const workspacesShown = toolShown && tool === "workspaces";
  const playerOnly = focusMode && playerInFocus && music.frameOpen;
  const soundsShown = playerOnly || (toolShown && tool === "sounds");
  const timerIsCollapsed = timerCollapsed || ((toolShown || playerOnly) && squeezed === "timer");
  const playerOpen = music.frameOpen && soundsPage === "music";
  const toolIsCollapsed = toolCollapsed || (timerShown && squeezed === "tool");
  const timerOpen = timerShown && !timerIsCollapsed;

  // Only the tab that controls the timer has anything to save.
  const notSaved = problem !== null && !readOnly;

  // Notices and tools share a corner. The timer title keeps the warning, and
  // the notice returns once the tool is closed. Zen shows no windows.
  const cornerFree = !zen && !toolShown && !playerOnly;
  const noticeShown = notSaved && cornerFree && !(noticeHidden && problem === "unavailable");
  const sceneNoticeShown = failedSceneId === scene.id && !sceneNoticeHidden && cornerFree && !noticeShown;

  const zenControls = useZenControls({
    active: zen,
    waiting: timer.status === "completed" && !readOnly,
    controlsRef: zenControlsRef,
    sceneRef,
  });

  // Providers want their players in sight, so out of sight they pause.
  const playerInSight = playerOnly || (soundsShown && playerOpen && !(toolIsCollapsed && !phone));

  useEffect(() => music.embed.setCovered("window", !playerInSight), [music.embed, playerInSight]);

  // On a phone the player needs the space of the open timer.
  if (playerWasOpen !== playerOpen) {
    setPlayerWasOpen(playerOpen);

    if (soundsShown && isPhone()) {
      setSqueezed(playerOpen
        ? "timer"
        : null);
    }
  }

  function squeeze() {
    // In Focus a collapsed player would only be a paused one.
    if (focusMode) {
      setSqueezed("timer");
    }
    else if (!isPhone()) {
      setSqueezed(openedLast.current === "tool"
        ? "timer"
        : "tool");
    }
  }

  useOverlap(timerWindowRef, tasksWindowRef, timerShown && tasksShown, squeeze);
  useOverlap(timerWindowRef, notesWindowRef, timerShown && notesShown, squeeze);
  useOverlap(timerWindowRef, sceneWindowRef, timerShown && sceneShown, squeeze);
  useOverlap(timerWindowRef, workspacesWindowRef, timerShown && workspacesShown, squeeze);
  useOverlap(timerWindowRef, soundsWindowRef, timerShown && soundsShown, squeeze);

  // On a phone a sheet can take exactly the space below the timer.
  useEffect(() => {
    const timerWindow = timerWindowRef.current!;
    const observer = new ResizeObserver(() => {
      mainRef.current?.style.setProperty("--timer-height", `${timerWindow.offsetHeight}px`);
    });

    observer.observe(timerWindow);

    return () => observer.disconnect();
  }, []);

  const onSceneLoad = useCallback(() => setFailedSceneId(null), []);
  const onSceneFail = useCallback((id: string) => {
    setFailedSceneId(id);
    setSceneNoticeHidden(false);
  }, []);

  // Each workspace opens with its own windows. The window that lists them stays,
  // and a sheet on a phone never opens by itself.
  if (!loading && shownId !== workspace.id) {
    const { panels } = workspace;

    setShownId(workspace.id);
    setTool(tool === "workspaces"
      ? tool
      : rememberedTool());
    setSceneOpened(sceneOpened || panels.tool === "scene");
    // Restoring a backup can open another workspace, and the settings show the result.
    setTimerHidden(panels.timerHidden && timer.status === "idle" && !settingsOpen);
    setTimerCollapsed(panels.timerCollapsed && !settingsOpen);
    setToolCollapsed(false);
    setResettingId(null);
    setSqueezed(null);
  }

  if (noticeHidden && !notSaved) {
    setNoticeHidden(false);
  }

  // Each change below removes the control that caused it, so the new state is
  // applied first and focus then moves to a control that is still visible.
  function enterFocus() {
    const playerShown = soundsShown && playerOpen && !toolIsCollapsed;

    flushSync(() => {
      setMode("focus");
      // On a phone the sheet with the player has to close before Focus can be pressed.
      setPlayerInFocus(playerShown || (isPhone() && music.frameOpen));
      setResettingId(null);
    });
    exitButtonRef.current?.focus();
  }

  function exitFocus() {
    flushSync(() => setMode("workspace"));
    focusButtonRef.current?.focus();
  }

  function hidePlayer() {
    flushSync(() => {
      setPlayerInFocus(false);
      setSqueezed(null);
    });
    exitButtonRef.current?.focus();
  }

  function enterZen() {
    flushSync(() => {
      setMode("zen");
      setResettingId(null);
    });
    // Not a button, because keyboard focus would keep the controls on the screen.
    sceneRef.current?.focus();
  }

  function exitZen() {
    flushSync(() => setMode("workspace"));
    zenButtonRef.current?.focus();
  }

  function rememberedTool(): Tool | null {
    return isPhone()
      ? null
      : workspace.panels.tool;
  }

  /** The workspace opens with this tool next time. Its list is only passing by. */
  function remember(next: Tool | null) {
    if (next !== "workspaces" && !readOnly && next !== workspace.panels.tool) {
      void controls.setPanels({ tool: next });
    }
  }

  /** What a tool needs from the timer on a phone. */
  function squeezeFor(next: Tool, detailOpen: boolean): "timer" | null {
    return ((next === "notes" || next === "workspaces" || next === "sounds") && detailOpen && isPhone()) || ((next === "tasks" || next === "workspaces" || next === "sounds") && window.matchMedia(LOW_PHONE).matches)
      ? "timer"
      : null;
  }

  function openTool(next: Tool, view: WorkspacesView = { type: "list" }) {
    openedLast.current = "tool";
    remember(next);
    flushSync(() => {
      setMode("workspace");
      setTool(next);
      setToolCollapsed(false);
      setWorkspacesView(view);
      setSqueezed(squeezeFor(next, next === "workspaces"
        ? view.type !== "list"
        : next === "sounds"
          ? playerOpen
          : noteDraft.get() !== null));

      if (next === "scene") {
        setSceneOpened(true);
      }

      if (isPhone()) {
        setSettingsOpen(false);
      }
    });

    // The name field of a new workspace has taken the focus.
    if (view.type === "new") {
      return;
    }

    ({
      tasks: tasksTitleRef,
      notes: notesTitleRef,
      scene: sceneTitleRef,
      sounds: soundsTitleRef,
      workspaces: workspacesTitleRef,
    })[next].current?.focus();
  }

  function closeTool() {
    const button = tool && {
      tasks: tasksButtonRef,
      notes: notesButtonRef,
      scene: sceneButtonRef,
      sounds: soundsButtonRef,
      workspaces: workspaceButtonRef,
    }[tool];

    // The list of workspaces took the place of another tool, which now returns.
    const next = tool === "workspaces"
      ? rememberedTool()
      : null;

    if (tool !== "workspaces") {
      remember(null);
    }

    flushSync(() => {
      setTool(next);
      setWorkspacesView({ type: "list" });
      setSqueezed(null);
    });
    button?.current?.focus();
  }

  /** On a phone the sheet would cover the workspace that it opens. */
  function chooseWorkspace(id: string) {
    void controls.openWorkspace(id);

    if (isPhone()) {
      flushSync(() => setTool(null));
      workspaceButtonRef.current?.focus();
    }
  }

  /** A new workspace starts without open tools. */
  function showNewWorkspace() {
    flushSync(() => {
      setTool(null);
      setWorkspacesView({ type: "list" });
      setSqueezed(null);
    });
    workspaceButtonRef.current?.focus();
  }

  function changeWorkspacesView(view: WorkspacesView) {
    setWorkspacesView(view);

    if (isPhone()) {
      setSqueezed(squeezeFor("workspaces", view.type !== "list"));
    }
  }

  function toggleToolCollapsed() {
    if (toolIsCollapsed) {
      openedLast.current = "tool";
      setSqueezed(null);
    }

    setToolCollapsed(!toolIsCollapsed);
  }

  /** Choosing the scene that failed tries it again. */
  function chooseScene(id: string) {
    setFailedSceneId(null);
    setSceneAttempt(attempt => attempt + 1);

    if (id !== settings.scene) {
      void controls.setScene(id);
    }
  }

  function toggleTimerCollapsed() {
    if (timerIsCollapsed) {
      openedLast.current = "timer";
      setSqueezed(null);
    }

    setTimerCollapsed(!timerIsCollapsed);
    void controls.setPanels({ timerCollapsed: !timerIsCollapsed });
  }

  function toggleSettings() {
    openedLast.current = "timer";
    setSettingsOpen(!settingsOpen);

    // A tool that made room for the settings comes back, unless they still overlap.
    setSqueezed(null);

    if (isPhone()) {
      remember(null);
      setTool(null);
    }
  }

  function hideTimer() {
    void controls.setPanels({ timerHidden: true });
    flushSync(() => {
      setTimerHidden(true);
      setSqueezed(null);
    });
    timerButtonRef.current?.focus();
  }

  function toggleTimer() {
    if (!timerHidden) {
      hideTimer();
      return;
    }

    openedLast.current = "timer";
    void controls.setPanels({ timerHidden: false });
    flushSync(() => setTimerHidden(false));
    (titleRef.current ?? collapseButtonRef.current)?.focus();
  }

  function askReset() {
    if (timer.status !== "running" && timer.status !== "paused") {
      return;
    }

    // Nothing is lost in the first second, so there is nothing to confirm.
    if (timer.interval.durationMs - remainingMs(timer, Date.now()) < 1000) {
      controls.reset();
      return;
    }

    flushSync(() => setResettingId(timer.interval.id));
    keepButtonRef.current?.focus();
  }

  function cancelReset() {
    flushSync(() => setResettingId(null));
    resetButtonRef.current?.focus();
  }

  function closeSettings() {
    flushSync(() => {
      setSettingsOpen(false);
      setSqueezed(null);
    });
    settingsButtonRef.current?.focus();
  }

  function hideNotice() {
    flushSync(() => setNoticeHidden(true));
    (notSavedRef.current ?? collapseButtonRef.current)?.focus();
  }

  function showNotice() {
    remember(null);
    flushSync(() => {
      setNoticeHidden(false);
      setTool(null);
      setSqueezed(null);
    });
    noticeTitleRef.current?.focus();
  }

  function leaveSceneNotice(change: () => void) {
    flushSync(change);

    // In Focus the dock is hidden, and a read-only tab has no Scene button.
    if (focusMode) {
      exitButtonRef.current?.focus();
    }
    else {
      (sceneButtonRef.current ?? timerButtonRef.current)?.focus();
    }
  }

  async function leaveNotice(action: () => Promise<void>) {
    await action();

    // The notice is gone if saving works again, and focus went with it.
    if (document.activeElement === document.body) {
      (titleRef.current ?? collapseButtonRef.current)?.focus();
    }
  }

  // Escape closes one thing at a time.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) {
      return;
    }

    if (confirmingReset && timerOpen) {
      cancelReset();
    }
    else if (settingsOpen && timerOpen && !focusMode && !readOnly) {
      closeSettings();
    }
    else if (toolShown) {
      closeTool();
    }
    else if (zen && !zenControls.visible) {
      zenControls.wake();
    }
    else if (zen) {
      exitZen();
    }
    else if (focusMode) {
      exitFocus();
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);

    window.addEventListener("keydown", listener);

    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <main ref={mainRef} className="relative h-dvh overflow-clip">
      <h1 className="sr-only">Flow</h1>
      <SceneBackdrop
        ref={sceneRef}
        scene={loading ? null : scene}
        attempt={sceneAttempt}
        onLoad={onSceneLoad}
        onFail={onSceneFail}
      >
        {!loading && settings.weather.kind !== "off" && (
          <WeatherCanvas
            kind={settings.weather.kind}
            intensity={settings.weather.intensity}
            still={reducedMotion}
          />
        )}
      </SceneBackdrop>
      <TimerStatus controls={controls} />
      <TimerWindow
        ref={timerWindowRef}
        controls={controls}
        shown={timerShown}
        zen={zen}
        collapsed={timerIsCollapsed}
        focusMode={focusMode}
        settingsOpen={settingsOpen}
        confirmingReset={confirmingReset}
        notSaved={notSaved && !noticeShown}
        titleRef={titleRef}
        collapseButtonRef={collapseButtonRef}
        settingsButtonRef={settingsButtonRef}
        resetButtonRef={resetButtonRef}
        keepButtonRef={keepButtonRef}
        notSavedRef={notSavedRef}
        onToggleCollapsed={toggleTimerCollapsed}
        onToggleSettings={toggleSettings}
        onHide={hideTimer}
        onShowNotice={showNotice}
        onAskReset={askReset}
        onCancelReset={cancelReset}
        onReset={controls.reset}
        onGoBack={() => void controls.openWorkspace(controls.owner.id)}
      />
      <div
        data-shown={focusMode}
        className={cn(
          windowSurface,
          "presence absolute right-(--edge-x) flex p-1.25 max-sm:bottom-(--edge-bottom) max-sm:left-(--edge-x) sm:top-(--edge-top)",
        )}
      >
        <Button ref={exitButtonRef} variant="ghost" size="dock" className="max-sm:flex-1 sm:h-11" onClick={exitFocus}>
          Exit focus
        </Button>
      </div>
      <Dock
        shown={mode === "workspace"}
        controls={controls}
        openTool={toolShown
          ? tool
          : null}
        soundsPlaying={sounds.playing || music.playing}
        timerShown={!timerHidden}
        toolButtonRefs={{
          tasks: tasksButtonRef,
          notes: notesButtonRef,
          scene: sceneButtonRef,
          sounds: soundsButtonRef,
        }}
        workspaceButtonRef={workspaceButtonRef}
        timerButtonRef={timerButtonRef}
        focusButtonRef={focusButtonRef}
        zenButtonRef={zenButtonRef}
        onToggleTool={next => toolShown && tool === next
          ? closeTool()
          : openTool(next)}
        onCreateWorkspace={() => openTool("workspaces", { type: "new" })}
        onManageWorkspaces={() => openTool("workspaces")}
        onToggleTimer={toggleTimer}
        onEnterFocus={enterFocus}
        onEnterZen={enterZen}
      />
      {!readOnly && (
        <TasksWindow
          ref={tasksWindowRef}
          controls={controls}
          shown={tasksShown}
          collapsed={tasksShown && toolIsCollapsed}
          titleRef={tasksTitleRef}
          onToggleCollapsed={toggleToolCollapsed}
          onHide={closeTool}
        />
      )}
      {!readOnly && (
        <NotesWindow
          ref={notesWindowRef}
          controls={controls}
          draft={noteDraft}
          shown={notesShown}
          collapsed={notesShown && toolIsCollapsed}
          titleRef={notesTitleRef}
          onToggleCollapsed={toggleToolCollapsed}
          onHide={closeTool}
          onOpenChange={noteOpen => setSqueezed(current => isPhone()
            ? squeezeFor("notes", noteOpen)
            : current)}
        />
      )}
      {!readOnly && (
        <SceneWindow
          ref={sceneWindowRef}
          shown={sceneShown}
          collapsed={sceneShown && toolIsCollapsed}
          withPictures={sceneOpened}
          sceneId={scene.id}
          failedSceneId={failedSceneId}
          weather={settings.weather}
          reducedMotion={reducedMotion}
          titleRef={sceneTitleRef}
          onToggleCollapsed={toggleToolCollapsed}
          onHide={closeTool}
          onChooseScene={chooseScene}
          onChangeWeather={controls.setWeather}
        />
      )}
      {!readOnly && (
        <SoundsWindow
          ref={soundsWindowRef}
          shown={soundsShown}
          collapsed={soundsShown && toolIsCollapsed}
          page={soundsPage}
          playerOnly={playerOnly}
          sounds={settings.sounds}
          controls={sounds}
          music={music}
          titleRef={soundsTitleRef}
          onToggleCollapsed={toggleToolCollapsed}
          onHide={playerOnly
            ? hidePlayer
            : closeTool}
          onChange={controls.setSounds}
          onChangePage={setSoundsPage}
        />
      )}
      {!readOnly && (
        <WorkspacesWindow
          ref={workspacesWindowRef}
          controls={controls}
          view={workspacesView}
          shown={workspacesShown}
          collapsed={workspacesShown && toolIsCollapsed}
          titleRef={workspacesTitleRef}
          onToggleCollapsed={toggleToolCollapsed}
          onHide={closeTool}
          onChangeView={changeWorkspacesView}
          onOpenWorkspace={chooseWorkspace}
          onCreated={showNewWorkspace}
        />
      )}
      <ZenControls
        ref={zenControlsRef}
        controls={controls}
        active={zen}
        visible={zenControls.visible}
        onExit={exitZen}
      />
      {/* Always present, so that screen readers notice when a message appears. */}
      <div role="status">
        {noticeShown && (
          <SavingNotice
            problem={problem}
            titleRef={noticeTitleRef}
            onRetry={() => leaveNotice(controls.retrySaving)}
            onStartFresh={() => leaveNotice(controls.startFresh)}
            onHide={hideNotice}
          />
        )}
        {notSaved && !cornerFree && <p className="sr-only">{SAVING_PROBLEM_TITLES[problem]}</p>}
        {SOUNDS.filter(({ id }) => sounds.status[id] === "failed").map(({ id, name }) => (
          <p key={id} className="sr-only">{`${name} did not load`}</p>
        ))}
        {music.problem && <p className="sr-only">{music.problem.title}</p>}
        {sceneNoticeShown && (
          <SceneNotice
            name={scene.name}
            onRetry={() => leaveSceneNotice(() => chooseScene(scene.id))}
            onChoose={readOnly
              ? undefined
              : () => openTool("scene")}
            onHide={() => leaveSceneNotice(() => setSceneNoticeHidden(true))}
          />
        )}
      </div>
    </main>
  );
}

function isPhone(): boolean {
  return window.matchMedia(PHONE).matches;
}
