import { NextRequest, NextResponse } from "next/server";
import { serverFetch } from "@/lib/serverFetch";

export const dynamic = "force-dynamic";

/**
 * Wrap raw 16-bit signed little-endian PCM into a standard WAV container
 * so all desktop & mobile browsers can play it natively via <audio>.
 */
function wrapPcmAsWav(
  pcmBuffer: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM subchunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

/**
 * Neural TTS endpoint (/api/tts)
 * Priority:
 * 1. OpenAI-compatible TTS (TTS_API_KEY / OPENAI_API_KEY)
 * 2. Google Gemini Native Neural TTS (GEMINI_API_KEY -> gemini-2.5-flash-preview-tts)
 * 3. DashScope Qwen-TTS (DASHSCOPE_API_KEY)
 * Fallback: 204 -> browser picks its best local neural Chinese voice
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { text?: string };
    const text = (body.text || "").trim().slice(0, 600);
    if (!text) {
      return NextResponse.json({ error: "Empty text" }, { status: 400 });
    }

    const ttsApiKey =
      process.env.TTS_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim();
    const ttsBaseUrl = (
      process.env.TTS_BASE_URL?.trim() ||
      process.env.OPENAI_BASE_URL?.trim() ||
      "https://api.openai.com/v1"
    ).replace(/\/$/, "");
    const ttsModel = process.env.TTS_MODEL?.trim() || "tts-1";
    const ttsVoice = process.env.TTS_VOICE?.trim() || "nova";

    // Path 1: OpenAI-compatible Neural TTS (/audio/speech)
    if (ttsApiKey) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch(`${ttsBaseUrl}/audio/speech`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${ttsApiKey}`,
          },
          body: JSON.stringify({
            model: ttsModel,
            voice: ttsVoice,
            input: text,
            response_format: "mp3",
            speed: 0.95,
          }),
          signal: controller.signal,
        });

        if (res.ok) {
          const audioBuffer = await res.arrayBuffer();
          return new NextResponse(audioBuffer, {
            status: 200,
            headers: {
              "Content-Type": "audio/mpeg",
              "X-TTS-Engine": `cloud-${ttsModel}-${ttsVoice}`,
              "Cache-Control": "private, max-age=3600",
            },
          });
        }
      } catch (err) {
        console.warn("[/api/tts] OpenAI-compatible TTS failed:", err);
      } finally {
        clearTimeout(timer);
      }
    }

    // Path 2: Google Gemini Native Neural TTS (opt-in via GEMINI_TTS_ENABLED=true due to proxy latency)
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const geminiTtsEnabled = process.env.GEMINI_TTS_ENABLED === "true";
    if (geminiKey && geminiTtsEnabled) {
      const geminiTtsModel =
        process.env.GEMINI_TTS_MODEL?.trim() || "gemini-2.5-flash-preview-tts";
      const geminiVoice = process.env.GEMINI_TTS_VOICE?.trim() || "Aoede";
      const geminiBase = (
        process.env.GEMINI_BASE_URL?.trim() ||
        "https://generativelanguage.googleapis.com"
      ).replace(/\/$/, "");
      const endpoint = `${geminiBase}/v1beta/models/${encodeURIComponent(
        geminiTtsModel
      )}:generateContent?key=${encodeURIComponent(geminiKey)}`;

      try {
        const res = await serverFetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `请用温暖、亲切、语速稍慢且清晰自然的中文农技专家语气，直接朗读以下内容给茶农听（不要增加多余开场白）：\n${text}`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: geminiVoice,
                  },
                },
              },
            },
          }),
          timeoutMs: 25000,
        });

        if (res.ok) {
          const data = await res.json<{
            candidates?: {
              content?: {
                parts?: {
                  inlineData?: { mimeType?: string; data?: string };
                }[];
              };
            }[];
          }>();

          const inline =
            data.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          if (inline?.data) {
            const rawBytes = Buffer.from(inline.data, "base64");
            const mime = (inline.mimeType || "").toLowerCase();
            // Gemini TTS usually outputs audio/L16;codec=pcm;rate=24000
            const sampleRateMatch = mime.match(/rate=(\d+)/);
            const sampleRate = sampleRateMatch
              ? Number(sampleRateMatch[1])
              : 24000;
            const wavBuffer = mime.includes("wav")
              ? rawBytes
              : wrapPcmAsWav(rawBytes, sampleRate, 1, 16);

            return new NextResponse(new Uint8Array(wavBuffer), {
              status: 200,
              headers: {
                "Content-Type": "audio/wav",
                "X-TTS-Engine": `gemini-tts-${geminiVoice}`,
                "Cache-Control": "private, max-age=3600",
              },
            });
          }
        } else {
          const errText = await res.text().catch(() => "");
          console.warn(
            `[/api/tts] Gemini TTS HTTP ${res.status}:`,
            errText.slice(0, 200)
          );
        }
      } catch (err) {
        console.warn("[/api/tts] Gemini TTS failed:", err);
      }
    }

    // Path 3: DashScope Qwen-TTS
    const dashscopeKey = process.env.DASHSCOPE_API_KEY?.trim();
    if (dashscopeKey) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch(
          "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${dashscopeKey}`,
            },
            body: JSON.stringify({
              model: process.env.DASHSCOPE_TTS_MODEL?.trim() || "qwen-tts",
              input: {
                text,
                voice: process.env.DASHSCOPE_TTS_VOICE?.trim() || "Cherry",
              },
            }),
            signal: controller.signal,
          }
        );

        if (res.ok) {
          const data = (await res.json()) as {
            output?: { audio?: { url?: string } };
          };
          const audioUrl = data.output?.audio?.url;
          if (audioUrl) {
            const audioRes = await fetch(audioUrl);
            if (audioRes.ok) {
              const buf = await audioRes.arrayBuffer();
              return new NextResponse(buf, {
                status: 200,
                headers: {
                  "Content-Type": "audio/wav",
                  "X-TTS-Engine": "dashscope-qwen-tts",
                  "Cache-Control": "private, max-age=3600",
                },
              });
            }
          }
        }
      } catch (err) {
        console.warn("[/api/tts] DashScope Qwen-TTS failed:", err);
      } finally {
        clearTimeout(timer);
      }
    }

    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
