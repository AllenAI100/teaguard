export interface CompressedImageResult {
  dataUrl: string;
  originalSizeKB: number;
  compressedSizeKB: number;
}

export interface VideoKeyframeResult {
  objectUrl: string;
  posterDataUrl: string;
  durationSec: number;
  durationLabel: string;
  sizeMB: number;
  warning?: string;
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const rounded = Math.round(sec);
  const mins = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.readAsDataURL(file);
  });
}

/**
 * Compress mobile camera images client-side using offscreen canvas
 * so tea-mountain weak-network uploads stay fast (~150-250KB).
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1280,
  quality = 0.82
): Promise<CompressedImageResult> {
  const originalSizeKB = Math.max(1, Math.round(file.size / 1024));
  const rawUrl = await readFileAsDataUrl(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("图片解码失败"));
      el.src = rawUrl;
    });

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        dataUrl: rawUrl,
        originalSizeKB,
        compressedSizeKB: originalSizeKB,
      };
    }

    ctx.drawImage(img, 0, 0, width, height);
    const compressedUrl = canvas.toDataURL("image/jpeg", quality);
    const compressedSizeKB = Math.max(
      1,
      Math.round((compressedUrl.length * 3) / 4 / 1024)
    );

    // Keep whichever is smaller
    if (compressedSizeKB < originalSizeKB) {
      return {
        dataUrl: compressedUrl,
        originalSizeKB,
        compressedSizeKB,
      };
    }
    return {
      dataUrl: rawUrl,
      originalSizeKB,
      compressedSizeKB: originalSizeKB,
    };
  } catch {
    return {
      dataUrl: rawUrl,
      originalSizeKB,
      compressedSizeKB: originalSizeKB,
    };
  }
}

/**
 * Validate video duration/size and extract a real JPEG keyframe on the client
 * so uploaded field videos show a true cover thumbnail and can be analyzed by VLM.
 */
export async function extractVideoKeyframe(
  file: File,
  maxSeconds = 20,
  maxMB = 30
): Promise<VideoKeyframeResult> {
  const objectUrl = URL.createObjectURL(file);
  const sizeMB = Number((file.size / (1024 * 1024)).toFixed(1));

  let durationSec = 0;
  let posterDataUrl = "";

  try {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("timeout")), 4500);
      video.onloadedmetadata = () => {
        clearTimeout(timer);
        durationSec = Number.isFinite(video.duration) ? video.duration : 0;
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject(new Error("video load error"));
      };
    });

    // Seek slightly into the clip to avoid black frame at t=0
    const seekTarget =
      durationSec > 1.2 ? Math.min(1, durationSec * 0.25) : 0.1;

    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => resolve(), 2500);
      video.onseeked = () => {
        clearTimeout(timer);
        resolve();
      };
      try {
        video.currentTime = seekTarget;
      } catch {
        clearTimeout(timer);
        resolve();
      }
    });

    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 360;
    const maxDim = 960;
    let w = vw;
    let h = vh;
    if (w > maxDim || h > maxDim) {
      if (w >= h) {
        h = Math.round((h * maxDim) / w);
        w = maxDim;
      } else {
        w = Math.round((w * maxDim) / h);
        h = maxDim;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0, w, h);
      posterDataUrl = canvas.toDataURL("image/jpeg", 0.8);
    }
  } catch {
    // Graceful fallback if browser cannot decode codec
  }

  let warning: string | undefined;
  if (durationSec > maxSeconds) {
    warning = `当前视频约 ${Math.round(durationSec)} 秒，建议拍摄 ${maxSeconds} 秒以内近景短视频，上传更稳、识别更准（已自动提取关键帧）。`;
  } else if (sizeMB > maxMB) {
    warning = `当前视频约 ${sizeMB} MB，体积偏大，茶山弱网建议控制在 ${maxMB} MB 以内（已自动提取关键帧）。`;
  }

  return {
    objectUrl,
    posterDataUrl,
    durationSec,
    durationLabel: formatDuration(durationSec),
    sizeMB,
    warning,
  };
}
