import { memo, useEffect, useRef, useState } from "react";

import type { Particle, WeatherKind } from "@/lib/scenes/weather";

import { createParticles, particleCount, placeRaindrop, placeSnowflake, RAIN_SLANT } from "@/lib/scenes/weather";

/** Skips frames on screens faster than about 100 Hz. */
const MIN_FRAME_MS = 9.5;

const MAX_PIXEL_RATIO = 2;

type WeatherCanvasProps = {
  kind: Exclude<WeatherKind, "off">;
  intensity: number;
  /** Draws one picture and no more, for people who asked for less motion. */
  still: boolean;
};

type Draw = (context: CanvasRenderingContext2D, particles: Particle[], time: number, width: number, height: number) => void;

const drawParticles: Record<WeatherCanvasProps["kind"], Draw> = {
  snow(context, particles, time, width, height) {
    context.fillStyle = "#ffffff";

    for (const particle of particles) {
      const { x, y, radius, opacity } = placeSnowflake(particle, time, width, height);

      context.globalAlpha = opacity;
      context.beginPath();
      context.arc(x, y, radius, 0, 2 * Math.PI);
      context.fill();
    }
  },
  rain(context, particles, time, width, height) {
    context.strokeStyle = "#d3e2f6";
    context.lineWidth = 1.25;

    for (const particle of particles) {
      const { x, y, length, opacity } = placeRaindrop(particle, time, width, height);

      context.globalAlpha = opacity;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + RAIN_SLANT * length, y + length);
      context.stroke();
    }
  },
};

/** Rain or snow over the scene. Frames never touch React state. */
export const WeatherCanvas = memo(({ kind, intensity, still }: WeatherCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [particles] = useState(() => createParticles());

  // Seconds of falling so far. Hidden time does not count, so nothing jumps.
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) {
      return;
    }

    let frame = 0;
    let last: number | null = null;

    function draw() {
      const { clientWidth: width, clientHeight: height } = canvas!;
      const count = particleCount({ kind, intensity }, width, height);

      context!.clearRect(0, 0, width, height);
      drawParticles[kind](context!, particles.slice(0, count), timeRef.current, width, height);
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);

      if (last !== null && now - last < MIN_FRAME_MS) {
        return;
      }

      timeRef.current += last === null
        ? 0
        : Math.min(now - last, 100) / 1000;
      last = now;
      draw();
    }

    function update() {
      cancelAnimationFrame(frame);
      last = null;

      if (!still && intensity > 0 && !document.hidden) {
        frame = requestAnimationFrame(tick);
      }
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);

      canvas!.width = Math.round(canvas!.clientWidth * ratio);
      canvas!.height = Math.round(canvas!.clientHeight * ratio);
      context!.scale(ratio, ratio);
      draw();
    }

    const observer = new ResizeObserver(resize);

    observer.observe(canvas);
    document.addEventListener("visibilitychange", update);
    update();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [kind, intensity, still, particles]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />;
});
