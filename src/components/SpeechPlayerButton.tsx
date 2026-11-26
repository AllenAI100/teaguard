"use client";

import React, { useEffect, useState } from "react";
import { Volume2, Square, Loader2 } from "lucide-react";
import {
  playWarmChineseSpeech,
  stopAllSpeech,
  unlockBrowserAudio,
} from "@/lib/ttsClient";

interface SpeechPlayerButtonProps {
  text: string;
  compact?: boolean;
}

export default function SpeechPlayerButton({
  text,
  compact = false,
}: SpeechPlayerButtonProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "playing">("idle");

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, [text]);

  const handleToggle = () => {
    if (status !== "idle") {
      stopAllSpeech();
      setStatus("idle");
      return;
    }

    // Unlock HTMLAudioElement synchronously inside user click gesture!
    unlockBrowserAudio();
    setStatus("loading");
    void playWarmChineseSpeech({
      text,
      onLoading: () => setStatus("loading"),
      onStart: () => setStatus("playing"),
      onEnd: () => setStatus("idle"),
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={status !== "idle"}
      className={`inline-flex items-center gap-2 rounded-full font-bold transition-all active:scale-95 shrink-0 ${
        compact ? "px-3 py-1.5 text-[13px]" : "px-3.5 py-2 text-[14px]"
      } ${
        status !== "idle"
          ? "bg-tea-deep text-white shadow-md ring-2 ring-tea-deep/25"
          : "bg-tea-bud text-tea-deep border border-tea-deep/25 hover:bg-tea-bud-strong"
      }`}
    >
      {status === "loading" ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>合成语音中…</span>
        </>
      ) : status === "playing" ? (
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
