"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  UserCheck,
  Film,
  BookOpen,
  Loader2,
} from "lucide-react";
import { VideoTutorial } from "@/types/tea";
import {
  playWarmChineseSpeech,
  stopAllSpeech,
  unlockBrowserAudio,
} from "@/lib/ttsClient";

interface VideoPlayerModalProps {
  video: VideoTutorial | null;
  onClose: () => void;
  onOpenPestDetail?: (pestId: string) => void;
}

export default function VideoPlayerModal({
  video,
  onClose,
  onOpenPestDetail,
}: VideoPlayerModalProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [isMuted, setIsMuted] = useState(false);
  const [speechState, setSpeechState] = useState<
    "idle" | "loading" | "speaking"
  >("idle");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const triggerNarration = (vid: VideoTutorial) => {
    setSpeechState("loading");
    void playWarmChineseSpeech({
      text: vid.narrationScript,
      onLoading: () => setSpeechState("loading"),
      onStart: () => setSpeechState("speaking"),
      onEnd: () => setSpeechState("idle"),
    });
  };

  // Start playback + narration when modal opens with a video
  useEffect(() => {
    if (!video) {
      stopTimer();
      stopAllSpeech();
      setIsPlaying(false);
      setProgress(0);
      setSpeechState("idle");
      return;
    }

    setProgress(0);
    setIsMuted(false);
    setIsPlaying(true);
    triggerNarration(video);

    return () => {
      stopTimer();
      stopAllSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video]);

  // Smooth caption progress ticker
  useEffect(() => {
    stopTimer();
    if (!video || !isPlaying) return;

    intervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          stopTimer();
          setIsPlaying(false);
          return 100;
        }
        return prev + 1.0; // ~20s smooth demo cycle matching natural voice narration
      });
    }, 200);

    return () => stopTimer();
  }, [isPlaying, video]);

  if (!video) return null;

  const captionCount = video.captions.length;
  const activeCaptionIndex = Math.min(
    Math.floor((progress / 100) * captionCount),
    captionCount - 1
  );
  const currentCaption = video.captions[activeCaptionIndex];

  const handleTogglePlay = () => {
    unlockBrowserAudio();
    if (isPlaying) {
      setIsPlaying(false);
      stopAllSpeech();
      setSpeechState("idle");
      return;
    }

    if (progress >= 100) {
      setProgress(0);
    }
    setIsPlaying(true);
    if (!isMuted) {
      triggerNarration(video);
    }
  };

  const handleReplay = () => {
    unlockBrowserAudio();
    stopAllSpeech();
    setProgress(0);
    setIsPlaying(true);
    if (!isMuted) {
      triggerNarration(video);
    }
  };

  const handleToggleMute = () => {
    unlockBrowserAudio();
    if (!isMuted) {
      setIsMuted(true);
      stopAllSpeech();
      setSpeechState("idle");
    } else {
      setIsMuted(false);
      if (isPlaying) {
        triggerNarration(video);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-slide-up"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`视频播放：${video.title}`}
    >
      <div
        className="w-full max-w-[430px] max-h-[92vh] bg-[#162016] text-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Video Header */}
        <div className="px-4 pt-4 pb-2.5 flex items-start justify-between gap-3 border-b border-white/10">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-tea-deep text-tea-bud">
                <Film className="w-3 h-3" />
                {video.categoryLabel}
              </span>
              <span className="text-[12px] text-white/70">{video.duration}</span>
            </div>
            <h3 className="text-[17px] font-bold leading-snug mt-1">
              {video.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭视频"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Simulated Field Video Viewport with Big Accessible Subtitles */}
        <div className="relative bg-black aspect-[16/11] w-full overflow-hidden shrink-0">
          <img
            src={video.poster}
            alt={video.title}
            className={`w-full h-full object-cover transition-transform duration-1000 ${
              isPlaying ? "scale-105 brightness-90" : "scale-100 brightness-75"
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/30" />

          {/* Top-left Speaker Pill */}
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm border border-white/15 text-[12px] font-semibold flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>{video.speaker}</span>
          </div>

          {/* Top-right Live Voice Status Pill */}
          {!isMuted && speechState !== "idle" && (
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-tea-deep/90 border border-white/20 text-[11px] font-bold flex items-center gap-1.5">
              {speechState === "loading" ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>合成真人解说…</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3 h-3 text-emerald-300" />
                  <span>解说播放中</span>
                </>
              )}
            </div>
          )}

          {/* Center Play/Pause Overlay Button */}
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? "暂停播放" : "开始播放"}
            className="absolute inset-0 flex items-center justify-center group"
          >
            <span
              className={`w-16 h-16 rounded-full flex items-center justify-center transition ${
                isPlaying
                  ? "bg-black/30 opacity-0 group-hover:opacity-100"
                  : "bg-tea-deep/90 shadow-xl ring-4 ring-white/25"
              }`}
            >
              {isPlaying ? (
                <Pause className="w-8 h-8 text-white" />
              ) : (
                <Play className="w-8 h-8 text-white fill-current ml-1" />
              )}
            </span>
          </button>

          {/* Large High-Contrast Elderly-Friendly Live Subtitle Box */}
          <div className="absolute inset-x-3 bottom-3 space-y-2">
            <div className="rounded-xl bg-black/75 backdrop-blur-sm border border-amber-300/35 px-3 py-2">
              <div className="flex items-center justify-between text-[11px] text-amber-300 font-bold mb-0.5">
                <span>大字实拍讲解字幕</span>
                <span>{currentCaption.timeRange}</span>
              </div>
              <p className="text-[15px] font-bold text-white leading-snug">
                {currentCaption.text}
              </p>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-1.5 bg-white/25 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Player Controls Bar */}
        <div className="px-4 py-2.5 bg-[#1D2B1D] border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="px-3.5 py-1.5 rounded-full bg-tea-deep hover:bg-tea-deep-light text-white text-[13px] font-bold flex items-center gap-1.5"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>暂停</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>{progress >= 100 ? "重播" : "播放"}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[12px] font-semibold flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>从头看</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[12px] font-semibold flex items-center gap-1.5"
          >
            {isMuted ? (
              <>
                <VolumeX className="w-4 h-4 text-amber-300" />
                <span>已静音（点开启）</span>
              </>
            ) : speechState === "loading" ? (
              <>
                <Loader2 className="w-4 h-4 text-emerald-300 animate-spin" />
                <span>合成解说中…</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-emerald-300" />
                <span>语音解说开</span>
              </>
            )}
          </button>
        </div>

        {/* Scrollable Interactive Video Keypoints / Chapters */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-2.5 no-scrollbar bg-tea-paper text-tea-ink">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-extrabold text-tea-ink">
              视频重点速览（点任意条直接跳转）
            </span>
            <span className="text-[11px] text-tea-ink-muted">
              若无声请点「从头看」
            </span>
          </div>

          <div className="space-y-2">
            {video.captions.map((cap, idx) => {
              const isCurrent = idx === activeCaptionIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    unlockBrowserAudio();
                    setProgress((idx / captionCount) * 100 + 2);
                    setIsPlaying(true);
                    if (!isMuted) {
                      void playWarmChineseSpeech({
                        text: cap.text,
                        onLoading: () => setSpeechState("loading"),
                        onStart: () => setSpeechState("speaking"),
                        onEnd: () => setSpeechState("idle"),
                      });
                    }
                  }}
                  className={`w-full text-left p-3 rounded-2xl border transition ${
                    isCurrent
                      ? "bg-tea-bud border-tea-deep shadow-sm"
                      : "bg-white border-tea-deep/12 hover:border-tea-deep/35"
                  }`}
                >
                  <div className="text-[11px] font-bold text-tea-deep">
                    {cap.timeRange}
                    {isCurrent ? " · 正在讲解" : ""}
                  </div>
                  <p className="text-[14px] font-medium text-tea-ink mt-0.5 leading-relaxed">
                    {cap.text}
                  </p>
                </button>
              );
            })}
          </div>

          {video.pestId && onOpenPestDetail && (
            <button
              type="button"
              onClick={() => {
                const id = video.pestId!;
                onClose();
                onOpenPestDetail(id);
              }}
              className="w-full py-2.5 rounded-2xl bg-tea-bud/80 text-tea-deep border border-tea-deep/20 font-bold text-[14px] flex items-center justify-center gap-1.5"
            >
              <BookOpen className="w-4 h-4" />
              <span>查看对应病虫防治方案与安全间隔期</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
