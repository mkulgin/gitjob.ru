"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  RUNNER_ACTIONS,
  POKE_REACTIONS,
  getContextualActions,
  isHolidaySeason,
  type RunnerAction,
  type RunnerMood,
} from "@/lib/runnerActions";
import { RUNNER_PAUSED_KEY } from "@/components/RunnerToggle";

const CELEBRATE_ACTION: RunnerAction = {
  text: "Ура! Прилетела свежая вакансия в ленту! 🔥",
  mood: "celebrate",
};

const PAUSED_ACTION: RunnerAction = {
  text: "На перерыве ☕",
  mood: "coffee",
};

function buildShuffledDeck(): RunnerAction[] {
  const contextual = getContextualActions();
  // Give time-of-day lines extra weight so users notice them naturally
  const pool: RunnerAction[] = [...RUNNER_ACTIONS, ...contextual, ...contextual];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool;
}

export default function HeaderRunner() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<number>(18);
  const dirRef = useRef<1 | -1>(1);
  const widthRef = useRef<number>(360);
  const stepPhaseRef = useRef<number>(0);
  const moodRef = useRef<RunnerMood>("run");
  const deckRef = useRef<RunnerAction[]>([]);
  const pokeIdxRef = useRef<number>(0);
  const holdUntilRef = useRef<number>(0);
  const edgeCooldownRef = useRef<number>(0);
  const restUntilRef = useRef<number>(0);
  const nextRestAtRef = useRef<number>(0);

  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [trackWidth, setTrackWidth] = useState(360);
  const [renderX, setRenderX] = useState(18);
  const [dir, setDir] = useState<1 | -1>(1);
  const [stepFrame, setStepFrame] = useState(0);
  const [resting, setResting] = useState(false);
  const [action, setAction] = useState<RunnerAction>(RUNNER_ACTIONS[0]);

  const drawNextAction = useCallback((): RunnerAction => {
    if (deckRef.current.length === 0) {
      deckRef.current = buildShuffledDeck();
    }
    return deckRef.current.pop() || RUNNER_ACTIONS[0];
  }, []);

  const applyAction = useCallback((next: RunnerAction, holdMs = 0) => {
    setAction(next);
    moodRef.current = next.mood;
    if (holdMs > 0) {
      holdUntilRef.current = Date.now() + holdMs;
    }
  }, []);

  // Sync paused state + reduced motion
  useEffect(() => {
    try {
      setPaused(localStorage.getItem(RUNNER_PAUSED_KEY) === "1");
    } catch {}

    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq) {
      setReducedMotion(mq.matches);
      const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.("change", onMq);
      return () => mq.removeEventListener?.("change", onMq);
    }
  }, []);

  // Listen to pause, new vacancies, and live user interaction events
  useEffect(() => {
    const onPause = (e: Event) => {
      const ce = e as CustomEvent<boolean>;
      setPaused(Boolean(ce.detail));
    };
    const onNewVacancies = () => {
      applyAction(CELEBRATE_ACTION, 6000);
    };
    const onMascotEvent = (e: Event) => {
      const ce = e as CustomEvent<RunnerAction>;
      if (ce.detail && ce.detail.text) {
        applyAction(
          {
            text: ce.detail.text,
            mood: ce.detail.mood || "wave",
          },
          4800
        );
      }
    };
    window.addEventListener("gitjob:runner-pause", onPause);
    window.addEventListener("gitjob:new-vacancies", onNewVacancies);
    window.addEventListener("gitjob:mascot-event", onMascotEvent);
    return () => {
      window.removeEventListener("gitjob:runner-pause", onPause);
      window.removeEventListener("gitjob:new-vacancies", onNewVacancies);
      window.removeEventListener("gitjob:mascot-event", onMascotEvent);
    };
  }, [applyAction]);

  // Measure track width
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 60) {
        widthRef.current = w;
        setTrackWidth(w);
      }
    };
    measure();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Pick initial random action after hydration
  useEffect(() => {
    deckRef.current = buildShuffledDeck();
    pokeIdxRef.current = Math.floor(Math.random() * POKE_REACTIONS.length);
    applyAction(drawNextAction());
  }, [applyAction, drawNextAction]);

  // Rotate funny actions every 5.2s (respecting hold lock from interactive events)
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      if (Date.now() < holdUntilRef.current) return;
      applyAction(drawNextAction());
    }, 14000);
    return () => clearInterval(id);
  }, [paused, applyAction, drawNextAction]);

  // Smooth walking loop (throttled to ~20fps state updates for minimal CPU)
  useEffect(() => {
    if (paused || reducedMotion) return;
    let rafId = 0;
    let lastTs = performance.now();
    let lastCommit = lastTs;

    const tick = (ts: number) => {
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;

      const nowWall = Date.now();
      if (nextRestAtRef.current === 0) {
        nextRestAtRef.current = nowWall + 18000;
      }
      if (nowWall >= nextRestAtRef.current && nowWall > restUntilRef.current) {
        restUntilRef.current = nowWall + 6500 + Math.random() * 2500;
        nextRestAtRef.current = restUntilRef.current + 18000 + Math.random() * 8000;
      }
      const isResting = nowWall < restUntilRef.current;

      const mood = moodRef.current;
      const baseSpeed =
        mood === "sprint" ? 18 :
        mood === "net" ? 14 :
        mood === "run" ? 13 :
        mood === "magnet" ? 12 :
        mood === "jump" ? 11 :
        mood === "coffee" ? 10 :
        mood === "lantern" ? 10 :
        mood === "laptop" ? 9 :
        mood === "celebrate" ? 9 :
        mood === "binoculars" ? 4.5 :
        mood === "peek" ? 4.5 :
        0; // sweat, wave, stretch = stationary micro-scene
      const speed = isResting ? 0 : baseSpeed;

      const maxX = Math.max(40, widthRef.current - 30);
      const minX = 8;

      if (speed > 0) {
        let nextX = posRef.current + dirRef.current * speed * dt;
        let hitEdge = false;
        if (nextX >= maxX) {
          nextX = maxX;
          dirRef.current = -1;
          hitEdge = true;
        } else if (nextX <= minX) {
          nextX = minX;
          dirRef.current = 1;
          hitEdge = true;
        }
        posRef.current = nextX;
        stepPhaseRef.current += dt * (mood === "sprint" ? 3.8 : 2.8);

        // Calm pause on reaching edge
        if (hitEdge) {
          restUntilRef.current = nowWall + 4000;
          if (nowWall > holdUntilRef.current && nowWall > edgeCooldownRef.current && Math.random() < 0.3) {
            edgeCooldownRef.current = nowWall + 30000;
            const edgeEvents: RunnerAction[] = [
              { text: "Оглядываю горизонт с края шапки - где там свежие офферы?…", mood: "binoculars" },
              { text: "Спокойно проверяю дальние карьерные сайты…", mood: "peek" },
              { text: "Небольшая передышка с кофе - и иду обратно ☕", mood: "coffee" },
            ];
            const pick = edgeEvents[Math.floor(Math.random() * edgeEvents.length)];
            setAction(pick);
            moodRef.current = pick.mood;
            holdUntilRef.current = nowWall + 6000;
          }
        }
      } else if (!isResting) {
        // Gentle slow hand wave / stretch when in stationary mood
        stepPhaseRef.current += dt * (mood === "wave" ? 1.6 : 1.1);
      }

      if (ts - lastCommit >= 70) {
        lastCommit = ts;
        setRenderX(Math.round(posRef.current));
        setDir(dirRef.current);
        setStepFrame(Math.floor(stepPhaseRef.current) % 4);
        setResting(isResting);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, reducedMotion]);

  const isHoliday = isHolidaySeason();
  const activeAction = paused ? PAUSED_ACTION : action;
  const mood = activeAction.mood;
  const isStationaryMood = mood === "sweat" || mood === "wave" || mood === "stretch";
  const isMoving = !paused && !reducedMotion && !isStationaryMood && !resting;

  // Place bubble on the side with more room so it never clips
  const bubbleOnLeft = renderX > trackWidth * 0.5;
  const availableBubblePx = bubbleOnLeft
    ? Math.max(120, Math.min(340, renderX - 10))
    : Math.max(120, Math.min(340, trackWidth - renderX - 30));

  const pokeRunner = () => {
    if (paused) return;
    const reaction = POKE_REACTIONS[pokeIdxRef.current % POKE_REACTIONS.length];
    pokeIdxRef.current += 1;
    applyAction(reaction, 4800);
    dirRef.current = dirRef.current === 1 ? -1 : 1;
    setDir(dirRef.current);
  };

  // Leg poses for 4-frame walk cycle
  const legA = !isMoving
    ? mood === "stretch"
      ? "M10 14 L7.5 20"
      : "M10 14 L8.2 20"
    : stepFrame === 0
    ? "M10 14 L6 20"
    : stepFrame === 1
    ? "M10 14 L9 20"
    : stepFrame === 2
    ? "M10 14 L14 19"
    : "M10 14 L11 20";

  const legB = !isMoving
    ? mood === "stretch"
      ? "M10 14 L12.5 20"
      : "M10 14 L11.8 20"
    : stepFrame === 0
    ? "M10 14 L14 19"
    : stepFrame === 1
    ? "M10 14 L11 20"
    : stepFrame === 2
    ? "M10 14 L6 20"
    : "M10 14 L9 20";

  // Back arm (armA)
  const armA =
    mood === "celebrate"
      ? stepFrame % 2 === 0
        ? "M10 9 L5.5 3.8"
        : "M10 9 L6.5 4.8"
      : mood === "stretch"
      ? stepFrame % 2 === 0
        ? "M10 9 L6.8 3.6"
        : "M10 9 L7.5 4.8"
      : mood === "wave"
      ? "M10 9 L6.8 13"
      : !isMoving
      ? "M10 9 L6.5 13"
      : stepFrame % 2 === 0
      ? "M10 9 L5 12"
      : "M10 9 L14 12";

  // Front/prop arm (armB)
  const armB =
    mood === "wave"
      ? stepFrame % 2 === 0
        ? "M10.5 9 L16.2 3.8"
        : "M10.5 9 L17.4 6.2"
      : mood === "celebrate"
      ? stepFrame % 2 === 0
        ? "M10.5 9 L15.8 3.6"
        : "M10.5 9 L14.8 4.8"
      : mood === "stretch"
      ? stepFrame % 2 === 0
        ? "M10.5 9 L14.2 3.6"
        : "M10.5 9 L13.5 4.8"
      : mood === "binoculars"
      ? "M10.5 9 L14.8 5.6"
      : mood === "peek"
      ? "M10.5 9 L15 7"
      : mood === "net"
      ? stepFrame % 2 === 0
        ? "M10.5 9 L15.5 8.2"
        : "M10.5 9 L15.5 9.4"
      : mood === "magnet"
      ? "M10.5 9 L15.2 9.8"
      : mood === "lantern"
      ? "M10.5 9 L15.5 9.2"
      : mood === "coffee"
      ? "M10.5 9 L15 11"
      : mood === "laptop"
      ? "M10.5 9 L15 12"
      : mood === "sweat"
      ? "M10.5 9 L13.2 5"
      : !isMoving
      ? "M10.5 9 L14 13"
      : stepFrame % 2 === 0
      ? "M10.5 9 L15 11"
      : "M10.5 9 L6 12";

  const bounceY =
    (mood === "jump" || mood === "celebrate") && !paused && !reducedMotion && !resting
      ? stepFrame % 2 === 0
        ? -1.5
        : 0
      : 0;

  return (
    <div
      ref={trackRef}
      onClick={pokeRunner}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pokeRunner();
        }
      }}
      title="Кликните, чтобы подбодрить искателя вакансий (кнопка паузы - в шапке справа)"
      aria-label={`Искатель вакансий: ${activeAction.text}`}
      className="relative h-8 w-full sm:w-auto sm:flex-1 min-w-0 shrink-0 sm:shrink overflow-hidden select-none cursor-pointer border-b border-dashed border-neutral-200/90 group"
    >
      {/* Speech bubble */}
      <div
        className="absolute top-1/2 -translate-y-1/2 pointer-events-none transition-[left,right] duration-150"
        style={
          bubbleOnLeft
            ? { right: `calc(100% - ${Math.max(24, renderX - 5)}px)` }
            : { left: `${renderX + 26}px` }
        }
      >
        <span
          style={{ maxWidth: `${availableBubblePx}px` }}
          className="inline-block truncate rounded-full border border-neutral-200/80 bg-neutral-50/85 px-2.5 py-0.5 text-[11px] text-neutral-500 group-hover:border-neutral-300 group-hover:bg-white group-hover:text-neutral-800 transition-colors"
        >
          {activeAction.text}
        </span>
      </div>

      {/* Little runner figure */}
      <div
        className="absolute bottom-0.5 left-0 will-change-transform"
        style={{
          transform: `translate3d(${renderX}px, ${bounceY}px, 0)`,
        }}
      >
        <svg
          width={isHoliday ? 25 : 24}
          height={isHoliday ? 25 : 22}
          viewBox={isHoliday ? "0 -3.5 24 25.5" : "0 0 24 22"}
          fill="none"
          className="text-neutral-500 group-hover:text-neutral-900 transition-colors"
          style={{ transform: dir === -1 ? "scaleX(-1)" : undefined }}
          aria-hidden="true"
        >
          {/* Speed lines disabled for calmer peripheral vision */}
          {false && mood === "sprint" && !paused && (
            <g stroke="#a3a3a3" strokeWidth="1.2" strokeLinecap="round">
              <line x1="0.8" y1="7" x2="4" y2="7" />
              <line x1="0" y1="11" x2="3.5" y2="11" />
              <line x1="1.2" y1="15" x2="3.8" y2="15" />
            </g>
          )}

          {/* Sweat drop when running/sweating */}
          {(mood === "sweat" || mood === "sprint" || mood === "run") && !paused && (
            <circle cx="6.2" cy="4.2" r="1.1" fill="#0ea5e9" />
          )}

          {/* Sparkle when jumping */}
          {mood === "jump" && !paused && (
            <path
              d="M16.5 1.8 L17.3 4 L19.5 4.8 L17.3 5.6 L16.5 7.8 L15.7 5.6 L13.5 4.8 L15.7 4 Z"
              fill="#f59e0b"
            />
          )}

          {/* Confetti / trophy stars when celebrating */}
          {mood === "celebrate" && !paused && (
            <g>
              <circle cx="5" cy="2.2" r="1" fill="#10b981" />
              <circle cx="17.5" cy="2" r="1.1" fill="#f59e0b" />
              <circle cx="11" cy="1.3" r="0.9" fill="#6366f1" />
            </g>
          )}

          {/* Friendly wave motion arc */}
          {mood === "wave" && !paused && (
            <path
              d="M17.5 2.5 Q19.5 3.5 19.2 5.8"
              stroke="#f59e0b"
              strokeWidth="1.2"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Relax sparkle when stretching */}
          {mood === "stretch" && !paused && (
            <path
              d="M8.5 1.5 Q10.5 0.5 12.5 1.5"
              stroke="#10b981"
              strokeWidth="1.1"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Head */}
          <circle cx="10.5" cy="4.8" r="2.3" stroke="currentColor" strokeWidth="1.6" />
          {/* Ded Moroz hat & beard during holiday season */}
          {isHoliday && (
            <g>
              {/* Red Santa cap */}
              <path
                d="M7.6 3.5 C8.4 -0.4, 11.4 -1.6, 13.4 0.8 C12.4 1.2, 12.8 2.4, 13.3 3.4 Z"
                fill="#dc2626"
              />
              {/* Hat tail drooping slightly back */}
              <path
                d="M8.6 1.2 C6.4 0.6, 5.2 2.0, 5.4 3.2"
                stroke="#dc2626"
                strokeWidth="1.7"
                strokeLinecap="round"
                fill="none"
              />
              {/* White pompom */}
              <circle cx="5.2" cy="3.4" r="1.15" fill="#ffffff" stroke="#d4d4d8" strokeWidth="0.5" />
              {/* White fur trim */}
              <rect x="7.3" y="2.6" width="6.4" height="1.5" rx="0.75" fill="#ffffff" stroke="#d4d4d8" strokeWidth="0.45" />
              {/* Little white beard */}
              <path
                d="M9.4 6.5 Q11.4 8.9 12.7 6.3 Z"
                fill="#ffffff"
                stroke="#d4d4d8"
                strokeWidth="0.45"
              />
            </g>
          )}
          {/* Torso / Ded Moroz coat */}
          {isHoliday ? (
            <g>
              <path
                d="M8.9 7.4 L11.9 7.4 L12.8 14.3 L7.6 14.3 Z"
                fill="#dc2626"
                stroke="#b91c1c"
                strokeWidth="0.5"
                strokeLinejoin="round"
              />
              <line x1="7.5" y1="14.3" x2="12.9" y2="14.3" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
              <line x1="10.4" y1="7.6" x2="10.2" y2="14" stroke="#ffffff" strokeWidth="0.9" strokeLinecap="round" />
            </g>
          ) : (
            <path
              d={
                mood === "sprint"
                  ? "M10.5 7.2 L9.3 14"
                  : mood === "stretch"
                  ? "M10.5 7.2 L10.8 14"
                  : "M10.5 7.2 L10 14"
              }
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          )}
          {/* Arms & Legs */}
          <path d={armA} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d={armB} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d={legA} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d={legB} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />

          {/* Props */}
          {mood === "peek" && (
            <g stroke="#0f766e" strokeWidth="1.3">
              <circle cx="17.2" cy="6.5" r="2" />
              <line x1="15.7" y1="8" x2="14.3" y2="9.3" strokeLinecap="round" />
            </g>
          )}

          {mood === "binoculars" && (
            <g>
              <rect x="13.8" y="3.8" width="4.4" height="2.2" rx="0.8" fill="#334155" />
              <circle cx="18.3" cy="4.9" r="0.9" fill="#0ea5e9" />
              {stepFrame % 2 === 0 && (
                <line
                  x1="20"
                  y1="4.9"
                  x2="22.5"
                  y2="4.4"
                  stroke="#0ea5e9"
                  strokeWidth="0.9"
                  strokeDasharray="1 1.2"
                  strokeLinecap="round"
                />
              )}
            </g>
          )}

          {mood === "magnet" && (
            <g>
              <path
                d="M18.8 8.2 L16.5 8.2 A1.8 1.8 0 0 0 16.5 11.8 L18.8 11.8"
                stroke="#ef4444"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
              <line x1="18.3" y1="8.2" x2="19.3" y2="8.2" stroke="#3b82f6" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="18.3" y1="11.8" x2="19.3" y2="11.8" stroke="#3b82f6" strokeWidth="1.6" strokeLinecap="round" />
              {stepFrame % 2 === 0 && (
                <>
                  <circle cx="21.4" cy="9" r="0.8" fill="#f59e0b" />
                  <circle cx="22.2" cy="11.2" r="0.7" fill="#f59e0b" />
                </>
              )}
            </g>
          )}

          {mood === "net" && (
            <g>
              <line x1="15" y1="9" x2="18.5" y2="5.5" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />
              <ellipse cx="19.8" cy="4.6" rx="2.1" ry="2.7" stroke="#10b981" strokeWidth="1.2" fill="rgba(16,185,129,0.14)" />
              {stepFrame % 2 === 0 && <circle cx="20.2" cy="4.6" r="0.85" fill="#f59e0b" />}
            </g>
          )}

          {mood === "lantern" && (
            <g>
              <circle cx="18.2" cy="12.2" r="3.4" fill="rgba(250, 204, 21, 0.25)" />
              <line x1="15.5" y1="9.2" x2="18.2" y2="9.8" stroke="#78350f" strokeWidth="1.1" strokeLinecap="round" />
              <rect x="16.9" y="10.2" width="2.6" height="3.5" rx="0.7" fill="#f59e0b" stroke="#b45309" strokeWidth="0.7" />
            </g>
          )}

          {mood === "coffee" && (
            <g>
              <rect x="15" y="9.5" width="3.4" height="3.2" rx="0.6" fill="#d97706" />
              <path d="M16 8.3 Q16.5 7.3 17 8.3" stroke="#a3a3a3" strokeWidth="0.9" fill="none" />
            </g>
          )}

          {mood === "laptop" && (
            <path
              d="M14.5 12.5 L18.2 12.5 L19.2 9.8"
              stroke="#4f46e5"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </div>
    </div>
  );
}
