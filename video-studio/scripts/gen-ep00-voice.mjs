#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const stylePath = path.join(rootDir, "src/editing-style.json");
const scriptPath = path.join(rootDir, "src/data/ep00-script.json");
const audioOutDir = path.join(rootDir, "public/audio/ep00");
const timelineOutPath = path.join(rootDir, "src/data/ep00-timeline.json");
const srtOutPath = path.join(rootDir, "out/ep00.srt");

fs.mkdirSync(audioOutDir, { recursive: true });
fs.mkdirSync(path.dirname(srtOutPath), { recursive: true });

const styleConfig = JSON.parse(fs.readFileSync(stylePath, "utf8"));
const scriptConfig = JSON.parse(fs.readFileSync(scriptPath, "utf8"));

const voiceId = styleConfig.audio?.voiceId || "voice_81wzvo14lrse";
const voiceStyle =
  styleConfig.audio?.voiceStyle ||
  "Friendly, clear, patient Chinese software engineer explaining a concept to a friend in natural conversational Mandarin, crisp diction, relaxed steady pace";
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

console.log(`Using voiceId=${voiceId}, fps=${fps}, segments=${scriptConfig.segments.length}`);

for (const seg of scriptConfig.segments) {
  const wavPath = path.join(audioOutDir, `${seg.id}.wav`);
  if (fs.existsSync(wavPath) && fs.statSync(wavPath).size > 10240) {
    console.log(`[SKIP] ${seg.id}.wav already exists (${fs.statSync(wavPath).size} bytes)`);
    continue;
  }

  console.log(`[TTS] Generating ${seg.id}.wav (${seg.text.length} chars)...`);
  execFileSync(
    "gemini-api",
    [
      "tts",
      seg.text,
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
}

let cursorSec = scriptConfig.introDelaySec ?? 1.5;
const timelineSegments = [];
const chaptersMap = new Map();
const subtitles = [];
const srtLines = [];
let srtCounter = 1;

for (const seg of scriptConfig.segments) {
  const wavPath = path.join(audioOutDir, `${seg.id}.wav`);
  const audioDurSec = getDurationSec(wavPath);
  const pauseAfterSec = seg.pauseAfterSec ?? 0.55;
  const slotDurSec = audioDurSec + pauseAfterSec;

  const startFrame = Math.round(cursorSec * fps);
  const audioFrames = Math.ceil(audioDurSec * fps);
  const durationInFrames = Math.ceil(slotDurSec * fps);

  if (!chaptersMap.has(seg.chapterIndex)) {
    chaptersMap.set(seg.chapterIndex, {
      index: seg.chapterIndex,
      label: seg.chapterLabel,
      startFrame: seg.chapterIndex === "01" ? 0 : startFrame,
    });
  }

  const chunks = Array.isArray(seg.subtitleChunks) && seg.subtitleChunks.length > 0
    ? seg.subtitleChunks
    : [seg.text.slice(0, 16)];
  const totalChars = chunks.reduce((acc, s) => acc + Math.max(1, s.length), 0);

  let subCursorSec = cursorSec;
  for (let i = 0; i < chunks.length; i++) {
    const chunkText = chunks[i];
    const ratio = Math.max(1, chunkText.length) / totalChars;
    const chunkDurSec = audioDurSec * ratio;
    const chunkStartSec = subCursorSec;
    const chunkEndSec = i === chunks.length - 1 ? cursorSec + audioDurSec : subCursorSec + chunkDurSec;

    subtitles.push({
      startFrame: Math.round(chunkStartSec * fps),
      endFrame: Math.max(Math.round(chunkStartSec * fps) + 12, Math.round(chunkEndSec * fps)),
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

  timelineSegments.push({
    ...seg,
    audioFile: `audio/ep00/${seg.id}.wav`,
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
  title: scriptConfig.title,
  voiceId,
  fps,
  totalDurationSec,
  totalFrames,
  chapters: Array.from(chaptersMap.values()),
  segments: timelineSegments,
  subtitles,
};

fs.writeFileSync(timelineOutPath, JSON.stringify(timeline, null, 2) + "\n", "utf8");
fs.writeFileSync(srtOutPath, srtLines.join("\n"), "utf8");

console.log(`\nDone! Total duration: ${totalDurationSec.toFixed(2)}s (${totalFrames} frames @ ${fps}fps)`);
console.log(`Timeline written to: ${timelineOutPath}`);
console.log(`SRT written to:      ${srtOutPath}`);
