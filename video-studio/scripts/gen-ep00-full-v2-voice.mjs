#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const stylePath = path.join(rootDir, "src/editing-style.json");
const scriptPath = path.join(rootDir, "src/data/ep00-full-v2-script.json");
const audioOutDir = path.join(rootDir, "public/audio/ep00_full_v2");
const timelineOutPath = path.join(rootDir, "src/data/ep00-full-v2-timeline.json");
const srtOutPath = path.join(rootDir, "out/ep00-full-v2.srt");

fs.mkdirSync(audioOutDir, { recursive: true });
fs.mkdirSync(path.dirname(srtOutPath), { recursive: true });

const styleConfig = JSON.parse(fs.readFileSync(stylePath, "utf8"));
const scriptConfig = JSON.parse(fs.readFileSync(scriptPath, "utf8"));

const voiceId = styleConfig.audio?.voiceId || "voice_7u88dww598lb";
const voiceStyle =
  styleConfig.audio?.voiceStyle ||
  "Crisp, direct, natural 24-year-old Chinese software engineer explaining code and UI clearly like Mark Tech Workshop, brisk steady conversational pace, zero hype, zero announcer tone, clean pauses";
const fps = scriptConfig.fps || 30;

function formatSrtTime(sec) {
  const totalMs = Math.max(0, Math.round(sec * 1000));
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

function getDurationSec(wavPath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      wavPath,
    ],
    { encoding: "utf8" }
  ).trim();
  const dur = Number.parseFloat(out);
  if (!Number.isFinite(dur) || dur <= 0) {
    throw new Error(`Invalid duration for ${wavPath}: ${out}`);
  }
  return dur;
}

console.log(
  `Generating EP00 full atomic beats with voiceId=${voiceId}, fps=${fps}, beats=${scriptConfig.beats.length}`
);

for (const beat of scriptConfig.beats) {
  const wavPath = path.join(audioOutDir, `${beat.id}.wav`);
  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 10240) {
    console.log(`[SKIP] ${beat.id}.wav already exists (${fs.statSync(wavPath).size} bytes)`);
    continue;
  }

  console.log(`[TTS] Generating ${beat.id}.wav (${beat.text.length} chars)...`);
  let ok = false;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      execFileSync(
        "gemini-api",
        [
          "tts",
          beat.text,
          "--language",
          "zh-CN",
          "--voice",
          voiceId,
          "--style",
          voiceStyle,
          "--out",
          wavPath,
        ],
        { stdio: "inherit" }
      );
      ok = true;
      break;
    } catch (err) {
      console.warn(`[WARN] ${beat.id} attempt ${attempt} failed, retrying...`);
      if (attempt === 3) throw err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);
    }
  }
  if (!ok) throw new Error(`Failed TTS for ${beat.id}`);
}

let cursorSec = scriptConfig.introDelaySec ?? 0.15;
const timelineBeats = [];
const chaptersMap = new Map();
const subtitles = [];
const srtLines = [];
let srtCounter = 1;

for (const beat of scriptConfig.beats) {
  const wavPath = path.join(audioOutDir, `${beat.id}.wav`);
  const audioDurSec = getDurationSec(wavPath);
  const pauseAfterSec = beat.pauseAfterSec ?? 0.22;
  const slotDurSec = audioDurSec + pauseAfterSec;

  const startFrame = Math.round(cursorSec * fps);
  const audioFrames = Math.ceil(audioDurSec * fps);
  const durationInFrames = Math.ceil(slotDurSec * fps);

  if (!chaptersMap.has(beat.chapterIndex)) {
    chaptersMap.set(beat.chapterIndex, {
      index: beat.chapterIndex,
      label: beat.chapterLabel,
      startFrame: beat.chapterIndex === "01" ? 0 : startFrame,
    });
  }

  const chunks =
    Array.isArray(beat.subtitleChunks) && beat.subtitleChunks.length > 0
      ? beat.subtitleChunks
      : [beat.text.slice(0, 16)];
  const totalChars = chunks.reduce((acc, s) => acc + Math.max(1, s.length), 0);

  let subCursorSec = cursorSec;
  for (let i = 0; i < chunks.length; i++) {
    const chunkText = chunks[i];
    const ratio = Math.max(1, chunkText.length) / totalChars;
    const chunkDurSec = audioDurSec * ratio;
    const chunkStartSec = subCursorSec;
    const chunkEndSec =
      i === chunks.length - 1 ? cursorSec + audioDurSec : subCursorSec + chunkDurSec;

    subtitles.push({
      startFrame: Math.round(chunkStartSec * fps),
      endFrame: Math.max(
        Math.round(chunkStartSec * fps) + 12,
        Math.round(chunkEndSec * fps)
      ),
      text: chunkText,
    });

    srtLines.push(
      `${srtCounter}`,
      `${formatSrtTime(chunkStartSec)} --> ${formatSrtTime(chunkEndSec)}`,
      chunkText,
      ""
    );
    srtCounter += 1;
    subCursorSec = chunkEndSec;
  }

  timelineBeats.push({
    ...beat,
    audioFile: `audio/ep00_full_v2/${beat.id}.wav`,
    audioDurationSec: Number(audioDurSec.toFixed(3)),
    slotDurationSec: Number(slotDurSec.toFixed(3)),
    startSec: Number(cursorSec.toFixed(3)),
    endSec: Number((cursorSec + slotDurSec).toFixed(3)),
    startFrame,
    audioFrames,
    durationInFrames,
  });

  cursorSec += slotDurSec;
}

const totalDurationSec = Number(cursorSec.toFixed(3));
const totalFrames = Math.ceil(cursorSec * fps);

const timeline = {
  episode: scriptConfig.episode,
  voiceId,
  fps,
  totalDurationSec,
  totalFrames,
  chapters: Array.from(chaptersMap.values()),
  beats: timelineBeats,
  subtitles,
};

fs.writeFileSync(timelineOutPath, JSON.stringify(timeline, null, 2) + "\n", "utf8");
fs.writeFileSync(srtOutPath, srtLines.join("\n"), "utf8");

console.log(`\nDone! Total duration: ${totalDurationSec.toFixed(2)}s (${totalFrames} frames @ ${fps}fps)`);
console.log(`Timeline written to: ${timelineOutPath}`);
console.log(`SRT written to:      ${srtOutPath}`);
