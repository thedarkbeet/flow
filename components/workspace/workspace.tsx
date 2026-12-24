"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { SceneBackdrop } from "@/components/scenes/scene-backdrop";
import { WeatherCanvas } from "@/components/scenes/weather-canvas";
import { Button } from "@/components/ui/button";
import { useOverlap } from "@/hooks/use-overlap";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useSounds } from "@/hooks/use-sounds";
import { useTimer } from "@/hooks/use-timer";
import { useZenControls } from "@/hooks/use-zen-controls";
import { SOUNDS } from "@/lib/audio/catalog";
import { findScene } from "@/lib/scenes/catalog";
import { remainingMs } from "@/lib/timer/timer";
import { cn } from "@/lib/utils";

import { Dock } from "./dock";
import { SAVING_PROBLEM_TITLES, SavingNotice } from "./saving-notice";
import { SceneNotice } from "./scene-notice";
import { SceneWindow } from "./scene-window";
import { SoundsWindow } from "./sounds-window";
import { TimerStatus } from "./timer-status";
import { TimerWindow } from "./timer-window";
import { windowSurface } from "./window";
import { ZenControls } from "./zen-controls";

type Mode = "workspace" | "focus" | "zen";

/** Windows that open from the dock in the same corner, one at a time. */
type Tool = "scene" | "sounds";

/** Below this width one panel shows at a time, and a tool is a sheet over the dock. */
const PHONE = "(width < 40rem)";

export function Workspace() {
  const controls = useTimer();
  const { loading, timer, settings, problem, readOnly } = controls;
  const scene = findScene(settings.scene);
  const reducedMotion = useReducedMotion();
  const sounds = useSounds(settings.sounds, !readOnly);

  const [mode, setMode] = useState<Mode>("workspace");
  const [timerHidden, setTimerHidden] = useState(false);
  const [timerCollapsed, setTimerCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [noticeHidden, setNoticeHidden] = useState(false);
  const [tool, setTool] = useState<Tool | null>(null);
  const [sceneOpened, setSceneOpened] = useState(false);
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
  const sceneWindowRef = useRef<HTMLElement>(null);
  const soundsWindowRef = useRef<HTMLElement>(null);
  const zenControlsRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const sceneTitleRef = useRef<HTMLHeadingElement>(null);
  const soundsTitleRef = useRef<HTMLHeadingElement>(null);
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
  const sceneShown = toolShown && tool === "scene";
  const soundsShown = toolShown && tool === "sounds";
  const timerIsCollapsed = timerCollapsed || (toolShown && squeezed === "timer");
  const toolIsCollapsed = toolCollapsed || (timerShown && squeezed === "tool");
  const timerOpen = timerShown && !timerIsCollapsed;

  // Only the tab that controls the timer has anything to save.
  const notSaved = problem !== null && !readOnly;

  // Notices and tools share a corner. The timer title keeps the warning, and
  // the notice returns once the tool is closed. Zen shows no windows.
  const cornerFree = !zen && !toolShown;
  const noticeShown = notSaved && cornerFree && !(noticeHidden && problem === "unavailable");
  const sceneNoticeShown = failedSceneId === scene.id && !sceneNoticeHidden && cornerFree && !noticeShown;

  const zenControls = useZenControls({
    active: zen,
    waiting: timer.status === "completed" && !readOnly,
    controlsRef: zenControlsRef,
    sceneRef,
  });

  function squeeze() {
    if (!isPhone()) {
      setSqueezed(openedLast.current === "tool"
        ? "timer"
        : "tool");
    }
  }

  useOverlap(timerWindowRef, sceneWindowRef, timerShown && sceneShown, squeeze);
  useOverlap(timerWindowRef, soundsWindowRef, timerShown && soundsShown, squeeze);

  const onSceneLoad = useCallback(() => setFailedSceneId(null), []);
  const onSceneFail = useCallback((id: string) => {
    setFailedSceneId(id);
    setSceneNoticeHidden(false);
  }, []);

  if (noticeHidden && !notSaved) {
    setNoticeHidden(false);
  }

  // Each change below removes the control that caused it, so the new state is
  // applied first and focus then moves to a control that is still visible.
  function enterFocus() {
    flushSync(() => {
      setMode("focus");
      setResettingId(null);
    });
    exitButtonRef.current?.focus();
  }

  function exitFocus() {
    flushSync(() => setMode("workspace"));
    focusButtonRef.current?.focus();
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

  function openTool(next: Tool) {
    openedLast.current = "tool";
    flushSync(() => {
      setMode("workspace");
      setTool(next);
      setToolCollapsed(false);
      setSqueezed(null);

      if (next === "scene") {
        setSceneOpened(true);
      }

      if (isPhone()) {
        setSettingsOpen(false);
      }
    });
    (next === "scene"
      ? sceneTitleRef
      : soundsTitleRef).current?.focus();
  }

  function closeTool() {
    const button = tool === "sounds"
      ? soundsButtonRef
      : sceneButtonRef;

    flushSync(() => {
      setTool(null);
      setSqueezed(null);
    });
    button.current?.focus();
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
  }

  function toggleSettings() {
    openedLast.current = "timer";
    setSettingsOpen(!settingsOpen);

    if (isPhone()) {
      setTool(null);
    }
  }

  function hideTimer() {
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
    flushSync(() => setSettingsOpen(false));
    settingsButtonRef.current?.focus();
  }

  function hideNotice() {
    flushSync(() => setNoticeHidden(true));
    (notSavedRef.current ?? collapseButtonRef.current)?.focus();
  }

  function showNotice() {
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
    <main className="relative h-dvh overflow-hidden">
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
        sceneShown={sceneShown}
        soundsShown={soundsShown}
        soundsPlaying={sounds.playing}
        timerShown={!timerHidden}
        sceneButtonRef={sceneButtonRef}
        soundsButtonRef={soundsButtonRef}
        timerButtonRef={timerButtonRef}
        focusButtonRef={focusButtonRef}
        zenButtonRef={zenButtonRef}
        onToggleScene={() => sceneShown
          ? closeTool()
          : openTool("scene")}
        onToggleSounds={() => soundsShown
          ? closeTool()
          : openTool("sounds")}
        onToggleTimer={toggleTimer}
        onEnterFocus={enterFocus}
        onEnterZen={enterZen}
      />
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
          sounds={settings.sounds}
          controls={sounds}
          titleRef={soundsTitleRef}
          onToggleCollapsed={toggleToolCollapsed}
          onHide={closeTool}
          onChange={controls.setSounds}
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
