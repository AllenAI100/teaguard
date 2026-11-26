"use client";

import React, { useEffect, useRef, useState } from "react";
import { Volume2, Square } from "lucide-react";

interface SpeechPlayerButtonProps {
  text: string;
  compact?: boolean;
}

export default function SpeechPlayerButton({
  text,
  compact = false,
}: SpeechPlayerButtonProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopPlayback = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser TTS cancellation issues
      }
    }
    setIsPlaying(false);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, [text]);

  const handleToggle = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }

    setIsPlaying(true);

    // Attempt native Chinese SpeechSynthesis with graceful timed visual fallback
    let usedNativeTts = false;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "zh-CN";
        utterance.rate = 0.92; // Slightly slower & clearer for elderly farmers
        utterance.onend = () => {
          setIsPlaying(false);
          if (timerRef.current) clearTimeout(timerRef.current);
        };
        utterance.onerror = () => {
          // Keep visual simulated animation running if browser blocks audio
        };
        window.speechSynthesis.speak(utterance);
        usedNativeTts = true;
      } catch {
        usedNativeTts = false;
      }
    }

    // Fallback safety timer (~18s) so playing state always terminates cleanly
    const durationMs = usedNativeTts
      ? Math.min(Math.max(text.length * 220, 10000), 35000)
      : 14000;
    timerRef.current = setTimeout(() => {
      setIsPlaying(false);
    }, durationMs);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={isPlaying}
      className={`inline-flex items-center gap-2 rounded-full font-bold transition-all active:scale-95 shrink-0 ${
        compact ? "px-3 py-1.5 text-[13px]" : "px-3.5 py-2 text-[14px]"
      } ${
        isPlaying
          ? "bg-tea-deep text-white shadow-md ring-2 ring-tea-deep/25"
          : "bg-tea-bud text-tea-deep border border-tea-deep/25 hover:bg-tea-bud-strong"
      }`}
    >
      {isPlaying ? (
        <>
          <span className="flex items-end gap-[2.5px] h-4" aria-hidden="true">
            <span className="w-[3px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-1" />
            <span className="w-[3px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-2" />
            <span className="w-[3px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-3" />
          </span>
          <span>播报中 · 停止</span>
          <Square className="w-3.5 h-3.5 fill-current" />
        </>
      ) : (
        <>
          <Volume2 className="w-4 h-4" />
          <span>语音播报</span>
        </>
      )}
    </button>
  );
}
