"use client";

/**
 * Unified warm Chinese speech player for TeaGuard:
 * - Uses a single persistent HTMLAudioElement unlocked synchronously on user click
 *   (with a tiny silent WAV) so async /api/tts audio ALWAYS plays reliably in Chrome/Safari/iOS.
 * - Caches synthesized WAV/MP3 blobs in memory for instant replay.
 * - Gracefully falls back to the highest-quality local browser Chinese voice if /api/tts fails.
 */

const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

const audioBlobCache = new Map<string, string>();
let sharedAudioEl: HTMLAudioElement | null = null;
let activeCancelToken = 0;

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudioEl) {
    sharedAudioEl = new Audio();
    sharedAudioEl.preload = "auto";
  }
  return sharedAudioEl;
}

/**
 * Call synchronously inside any click handler before async audio fetch
 * to satisfy browser autoplay gesture policies.
 */
export function unlockBrowserAudio(): void {
  const audio = getSharedAudio();
  if (!audio) return;
  try {
    audio.muted = true;
    audio.src = SILENT_WAV_DATA_URI;
    const p = audio.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        audio.pause();
        audio.muted = false;
      }).catch(() => {
        audio.muted = false;
      });
    } else {
      audio.muted = false;
    }
  } catch {
    audio.muted = false;
  }
}

function pickBestChineseVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const zhVoices = voices.filter(
    (v) =>
      v.lang.toLowerCase().startsWith("zh") ||
      v.name.includes("Chinese") ||
      v.name.includes("普通话") ||
      v.name.includes("中文")
  );
  if (zhVoices.length === 0) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const n = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();
    let score = 0;

    if (lang === "zh-cn" || lang === "zh_cn") score += 25;
    else if (lang.startsWith("zh-hans")) score += 20;
    else if (lang.startsWith("zh-tw")) score += 10;

    if (n.includes("xiaoxiao") || n.includes("yunxi") || n.includes("xiaoyi"))
      score += 100;
    if (n.includes("natural") || n.includes("neural")) score += 85;
    if (n.includes("google") && (n.includes("普通话") || lang.includes("cn")))
      score += 75;
    if (n.includes("premium") || n.includes("enhanced") || n.includes("siri"))
      score += 60;
    if (n.includes("online")) score += 30;
    if (n.includes("meijia") || n.includes("sinji")) score += 15;

    return score;
  };

  zhVoices.sort((a, b) => scoreVoice(b) - scoreVoice(a));
  return zhVoices[0] ?? null;
}

function splitIntoNaturalPhrases(text: string): string[] {
  const cleaned = text
    .replace(/\*\*/g, "")
    .replace(/[【】]/g, "，")
    .replace(/\s+/g, " ")
    .trim();

  const rawParts = cleaned
    .split(/(?<=[。！？；\n])/)
    .map((s) => s.trim())
    .filter(Boolean);

  return rawParts.length > 0 ? rawParts : [cleaned];
}

export function stopAllSpeech(): void {
  activeCancelToken += 1;
  if (sharedAudioEl) {
    try {
      sharedAudioEl.onended = null;
      sharedAudioEl.onerror = null;
      sharedAudioEl.pause();
      sharedAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export async function playWarmChineseSpeech(params: {
  text: string;
  onLoading?: () => void;
  onStart?: (engineLabel: string) => void;
  onEnd?: () => void;
}): Promise<void> {
  const { text, onLoading, onStart, onEnd } = params;
  stopAllSpeech();
  const myToken = ++activeCancelToken;

  // 1. Try cloud neural WAV/MP3 cache or /api/tts
  try {
    let blobUrl = audioBlobCache.get(text);
    if (!blobUrl) {
      onLoading?.();
      const controller = new AbortController();
      const fastTimeout = setTimeout(() => controller.abort(), 3500);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
          signal: controller.signal,
        });

        if (myToken !== activeCancelToken) return;

        if (res.status === 200) {
          const blob = await res.blob();
          if (blob.size > 100) {
            blobUrl = URL.createObjectURL(blob);
            audioBlobCache.set(text, blobUrl);
          }
        }
      } finally {
        clearTimeout(fastTimeout);
      }
    }

    if (blobUrl && myToken === activeCancelToken) {
      const audio = getSharedAudio();
      if (audio) {
        audio.muted = false;
        audio.volume = 1;
        audio.src = blobUrl;
        audio.currentTime = 0;
        audio.onended = () => {
          if (myToken === activeCancelToken) onEnd?.();
        };
        audio.onerror = () => {
          if (myToken === activeCancelToken) {
            // Fall back to local speechSynthesis if audio element fails
            void speakWithBrowserVoice(text, myToken, onStart, onEnd);
          }
        };
        await audio.play();
        if (myToken === activeCancelToken) {
          onStart?.("Gemini 神经语音");
        }
        return;
      }
    }
  } catch (err) {
    console.warn("[ttsClient] Cloud audio play failed, falling back to browser TTS:", err);
  }

  if (myToken !== activeCancelToken) return;
  await speakWithBrowserVoice(text, myToken, onStart, onEnd);
}

async function speakWithBrowserVoice(
  text: string,
  myToken: number,
  onStart?: (engineLabel: string) => void,
  onEnd?: () => void
): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onStart?.("静音字幕模式");
    setTimeout(() => {
      if (myToken === activeCancelToken) onEnd?.();
    }, 8000);
    return;
  }

  let bestVoice = pickBestChineseVoice();
  if (!bestVoice) {
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(resolve, 250);
      window.speechSynthesis.onvoiceschanged = () => {
        clearTimeout(timeout);
        resolve();
      };
    });
    bestVoice = pickBestChineseVoice();
  }

  if (myToken !== activeCancelToken) return;

  const phrases = splitIntoNaturalPhrases(text);
  const voiceLabel = bestVoice ? bestVoice.name : "系统中文语音";
  onStart?.(voiceLabel);

  const speakNext = (index: number) => {
    if (myToken !== activeCancelToken) return;
    if (index >= phrases.length) {
      onEnd?.();
      return;
    }

    try {
      const utter = new SpeechSynthesisUtterance(phrases[index]);
      utter.lang = bestVoice?.lang || "zh-CN";
      if (bestVoice) utter.voice = bestVoice;
      utter.rate = 0.96;
      utter.pitch = 1.03;
      utter.onend = () => {
        if (myToken !== activeCancelToken) return;
        setTimeout(() => speakNext(index + 1), 160);
      };
      utter.onerror = () => {
        if (myToken === activeCancelToken) onEnd?.();
      };
      window.speechSynthesis.speak(utter);
    } catch {
      if (myToken === activeCancelToken) onEnd?.();
    }
  };

  speakNext(0);
}
