"use client";

import { useEffect, useState } from "react";

type Mood = "normal" | "blink" | "wink" | "happy" | "look_left" | "look_right";

export default function BotAvatar({
  size = 28,
  thinking = false,
  className = "",
}: {
  size?: number;
  thinking?: boolean;
  className?: string;
}) {
  const [mood, setMood] = useState<Mood>("normal");

  // Natural idle facial expressions: gentle blink, occasional friendly wink & warm smile
  useEffect(() => {
    if (thinking) {
      let step = 0;
      const seq: Mood[] = ["look_left", "look_right", "blink"];
      const id = setInterval(() => {
        setMood(seq[step % seq.length]);
        step += 1;
      }, 650);
      return () => clearInterval(id);
    }

    let timeoutId: ReturnType<typeof setTimeout>;
    let resetId: ReturnType<typeof setTimeout>;

    const scheduleNext = () => {
      const waitMs = 2800 + Math.floor(Math.random() * 2800);
      timeoutId = setTimeout(() => {
        const r = Math.random();
        if (r < 0.52) {
          setMood("blink");
          resetId = setTimeout(() => {
            setMood("normal");
            scheduleNext();
          }, 160);
        } else if (r < 0.78) {
          setMood("wink");
          resetId = setTimeout(() => {
            setMood("normal");
            scheduleNext();
          }, 520);
        } else {
          setMood("happy");
          resetId = setTimeout(() => {
            setMood("normal");
            scheduleNext();
          }, 1100);
        }
      }, waitMs);
    };

    setMood("normal");
    scheduleNext();
    return () => {
      clearTimeout(timeoutId);
      clearTimeout(resetId);
    };
  }, [thinking]);

  const eyeShiftX = mood === "look_left" ? -1.1 : mood === "look_right" ? 1.1 : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Warm paper backdrop */}
      <rect width="36" height="36" rx="12" fill="#FFF7ED" />
      <rect
        x="0.75"
        y="0.75"
        width="34.5"
        height="34.5"
        rx="11.25"
        stroke="#FDBA74"
        strokeOpacity="0.85"
        strokeWidth="1.5"
      />
      {/* Antenna */}
      <line x1="18" y1="6.5" x2="18" y2="10.5" stroke="#C2410C" strokeWidth="1.8" strokeLinecap="round" />
      <circle
        cx="18"
        cy="5.8"
        r={mood === "happy" || thinking ? "2.3" : "2"}
        fill={thinking ? "#15803D" : "#C2410C"}
      />
      {/* Side ears */}
      <rect x="5.5" y="16" width="2.5" height="6" rx="1.25" fill="#FDBA74" />
      <rect x="28" y="16" width="2.5" height="6" rx="1.25" fill="#FDBA74" />
      {/* Friendly rounded robot head */}
      <rect x="8.5" y="10.5" width="19" height="17" rx="6.5" fill="#FFFFFF" stroke="#292524" strokeWidth="1.6" />
      {/* Soft dark visor */}
      <rect x="11.5" y="13.8" width="13" height="9.2" rx="3.5" fill="#292524" />

      {/* Left eye */}
      {mood === "blink" ? (
        <line x1="13.7" y1="17.6" x2="16.9" y2="17.6" stroke="#FDBA74" strokeWidth="1.6" strokeLinecap="round" />
      ) : mood === "happy" ? (
        <path d="M13.8 18.2C14.4 16.8 16.2 16.8 16.8 18.2" stroke="#FDBA74" strokeWidth="1.6" strokeLinecap="round" />
      ) : (
        <g transform={`translate(${eyeShiftX}, 0)`}>
          <circle cx="15.3" cy="17.5" r="1.55" fill="#FDBA74" />
          <circle cx="15.8" cy="17.0" r="0.48" fill="#FFFFFF" />
        </g>
      )}

      {/* Right eye */}
      {mood === "blink" || mood === "wink" ? (
        <path
          d="M19.1 17.7C19.8 17.1 21.6 17.1 22.3 17.7"
          stroke="#FDBA74"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ) : mood === "happy" ? (
        <path d="M19.2 18.2C19.8 16.8 21.6 16.8 22.2 18.2" stroke="#FDBA74" strokeWidth="1.6" strokeLinecap="round" />
      ) : (
        <g transform={`translate(${eyeShiftX}, 0)`}>
          <circle cx="20.7" cy="17.5" r="1.55" fill="#FDBA74" />
          <circle cx="21.2" cy="17.0" r="0.48" fill="#FFFFFF" />
        </g>
      )}

      {/* Expressive mouth */}
      {thinking ? (
        <circle cx="18" cy="20.8" r="1.05" fill="#86EFAC" />
      ) : mood === "happy" || mood === "wink" ? (
        <path
          d="M14.8 20.1C15.9 21.8 20.1 21.8 21.2 20.1"
          stroke="#86EFAC"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M15.4 20.5C16.2 21.4 19.8 21.4 20.6 20.5"
          stroke="#86EFAC"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}

      {/* Subtle rosy cheeks */}
      <circle cx="12.2" cy="24.6" r={mood === "happy" ? "1.4" : "1.1"} fill="#FED7AA" />
      <circle cx="23.8" cy="24.6" r={mood === "happy" ? "1.4" : "1.1"} fill="#FED7AA" />
    </svg>
  );
}
