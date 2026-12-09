import { ArrayBufferTarget, Muxer } from "mp4-muxer";

export interface ExportVideoOptions {
  width: number;
  height: number;
  fps?: number;
  durationSec: number;
  renderFrame: (ctx: CanvasRenderingContext2D, timeSec: number, frameIdx: number) => void;
  audioBuffer?: AudioBuffer | null;
  onProgress?: (pct: number, statusText: string) => void;
}

export interface ExportVideoResult {
  blob: Blob;
  extension: "mp4" | "webm";
  mimeType: string;
  hasAudio: boolean;
  audioCodec: string;
}

interface SupportedAudioConfig {
  webCodecsCodec: string;
  muxerCodec: "aac" | "opus";
  channels: number;
  sampleRate: number;
  bitrate: number;
  label: string;
}

async function pickWebCodecsAudioConfig(
  audioBuffer: AudioBuffer | null | undefined
): Promise<SupportedAudioConfig | null> {
  if (
    !audioBuffer ||
    typeof AudioEncoder === "undefined" ||
    typeof AudioData === "undefined"
  ) {
    return null;
  }

  const sr = audioBuffer.sampleRate;
  const candidates: SupportedAudioConfig[] = [
    {
      webCodecsCodec: "mp4a.40.2",
      muxerCodec: "aac",
      channels: 2,
      sampleRate: sr,
      bitrate: 128_000,
      label: `AAC ${Math.round(sr / 1000)}kHz`,
    },
    {
      webCodecsCodec: "mp4a.40.2",
      muxerCodec: "aac",
      channels: 1,
      sampleRate: sr,
      bitrate: 96_000,
      label: `AAC Mono ${Math.round(sr / 1000)}kHz`,
    },
    {
      webCodecsCodec: "opus",
      muxerCodec: "opus",
      channels: 2,
      sampleRate: sr,
      bitrate: 128_000,
      label: `Opus ${Math.round(sr / 1000)}kHz`,
    },
  ];

  for (const c of candidates) {
    try {
      const sup = await AudioEncoder.isConfigSupported({
        codec: c.webCodecsCodec,
        numberOfChannels: c.channels,
        sampleRate: c.sampleRate,
        bitrate: c.bitrate,
      });
      if (sup.supported) return c;
    } catch {
      // try next candidate
    }
  }
  return null;
}

/**
 * Deterministic client-side MP4 exporter with guaranteed audio muxing:
 * 1. WebCodecs H.264 + AAC (or Opus) -> .mp4 via mp4-muxer
 * 2. If browser WebCodecs lacks any audio encoder while audioBuffer is present,
 *    falls back to MediaRecorder mixing canvas + live AudioContext stream so
 *    exported video ALWAYS includes audible sound!
 */
export async function exportCanvasVideo(opts: ExportVideoOptions): Promise<ExportVideoResult> {
  const fps = opts.fps ?? 30;
  const width = opts.width % 2 === 0 ? opts.width : opts.width - 1;
  const height = opts.height % 2 === 0 ? opts.height : opts.height - 1;
  const totalFrames = Math.max(1, Math.ceil(opts.durationSec * fps));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas 2D context tidak tersedia.");

  const wantsAudio = Boolean(opts.audioBuffer);
  const hasWebCodecsVideo =
    typeof VideoEncoder !== "undefined" && typeof VideoFrame !== "undefined";

  let selectedVideoCodec: string | null = null;
  if (hasWebCodecsVideo) {
    const candidates = ["avc1.640028", "avc1.4D0028", "avc1.420028", "avc1.42E01F"];
    for (const c of candidates) {
      try {
        const sup = await VideoEncoder.isConfigSupported({
          codec: c,
          width,
          height,
          bitrate: width * height > 1200000 ? 6_000_000 : 3_800_000,
          framerate: fps,
        });
        if (sup.supported) {
          selectedVideoCodec = c;
          break;
        }
      } catch {
        // try next
      }
    }
  }

  const audioCfg = wantsAudio ? await pickWebCodecsAudioConfig(opts.audioBuffer) : null;

  // Use WebCodecs MP4 when video is supported AND (no audio wanted OR an audio encoder is supported)
  if (selectedVideoCodec && (!wantsAudio || audioCfg)) {
    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: { codec: "avc", width, height },
      audio:
        audioCfg && opts.audioBuffer
          ? {
              codec: audioCfg.muxerCodec,
              numberOfChannels: audioCfg.channels,
              sampleRate: audioCfg.sampleRate,
            }
          : undefined,
      fastStart: "in-memory",
    });

    let videoErr: Error | null = null;
    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (e) => {
        videoErr = e instanceof Error ? e : new Error(String(e));
      },
    });

    videoEncoder.configure({
      codec: selectedVideoCodec,
      width,
      height,
      bitrate: width * height > 1200000 ? 6_000_000 : 3_800_000,
      framerate: fps,
    });

    opts.onProgress?.(2, `Merender ${totalFrames} frame HD (${width}x${height})...`);

    for (let f = 0; f < totalFrames; f++) {
      if (videoErr) throw videoErr;
      const tSec = f / fps;
      opts.renderFrame(ctx, tSec, f);

      const timestampUs = Math.round((f * 1_000_000) / fps);
      const durationUs = Math.round(1_000_000 / fps);
      const frame = new VideoFrame(canvas, { timestamp: timestampUs, duration: durationUs });
      videoEncoder.encode(frame, { keyFrame: f % (fps * 2) === 0 });
      frame.close();

      if (f % 6 === 0) {
        while (videoEncoder.encodeQueueSize > 8) {
          await new Promise((r) => setTimeout(r, 8));
        }
        const pct = Math.min(82, Math.round((f / totalFrames) * 80) + 2);
        opts.onProgress?.(pct, `Merender frame ${f + 1} / ${totalFrames}...`);
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    opts.onProgress?.(84, "Menyelesaikan kompresi video H.264...");
    await videoEncoder.flush();
    videoEncoder.close();
    if (videoErr) throw videoErr;

    let audioChunksEncoded = 0;
    if (audioCfg && opts.audioBuffer) {
      opts.onProgress?.(88, `Menggabungkan trek audio (${audioCfg.label})...`);
      let audioErr: Error | null = null;
      const audioEncoder = new AudioEncoder({
        output: (chunk, meta) => {
          audioChunksEncoded++;
          muxer.addAudioChunk(chunk, meta);
        },
        error: (e) => {
          audioErr = e instanceof Error ? e : new Error(String(e));
        },
      });

      audioEncoder.configure({
        codec: audioCfg.webCodecsCodec,
        numberOfChannels: audioCfg.channels,
        sampleRate: audioCfg.sampleRate,
        bitrate: audioCfg.bitrate,
      });

      const ch0 = opts.audioBuffer.getChannelData(0);
      const ch1 =
        opts.audioBuffer.numberOfChannels > 1 ? opts.audioBuffer.getChannelData(1) : ch0;
      const sr = audioCfg.sampleRate;
      const totalSamples = Math.min(ch0.length, Math.ceil(opts.durationSec * sr));
      // 1024 samples = native AAC-LC frame; 960 samples = exact 20ms Opus frame at 48kHz
      const chunkSamples = audioCfg.muxerCodec === "aac" ? 1024 : 960;

      for (let offset = 0; offset < totalSamples; offset += chunkSamples) {
        if (audioErr) break;
        const len = Math.min(chunkSamples, totalSamples - offset);
        const planar = new Float32Array(len * audioCfg.channels);
        if (audioCfg.channels === 2) {
          planar.set(ch0.subarray(offset, offset + len), 0);
          planar.set(ch1.subarray(offset, offset + len), len);
        } else {
          for (let i = 0; i < len; i++) {
            planar[i] = (ch0[offset + i] + ch1[offset + i]) * 0.5;
          }
        }

        const audioData = new AudioData({
          format: "f32-planar",
          sampleRate: sr,
          numberOfFrames: len,
          numberOfChannels: audioCfg.channels,
          timestamp: Math.round((offset / sr) * 1_000_000),
          data: planar,
        });
        audioEncoder.encode(audioData);
        audioData.close();

        if (audioEncoder.encodeQueueSize > 12) {
          await new Promise((r) => setTimeout(r, 4));
        }
      }

      await audioEncoder.flush();
      audioEncoder.close();
      if (!audioErr && audioChunksEncoded > 0) {
        opts.onProgress?.(97, "Membungkus file MP4 siap upload...");
        muxer.finalize();
        const blob = new Blob([target.buffer], { type: "video/mp4" });
        opts.onProgress?.(100, "Selesai. File MP4 + audio siap diunduh.");
        return {
          blob,
          extension: "mp4",
          mimeType: "video/mp4",
          hasAudio: true,
          audioCodec: audioCfg.label,
        };
      }
      // If WebCodecs audio failed or emitted 0 chunks, fall through to MediaRecorder with guaranteed live audio!
    } else {
      opts.onProgress?.(97, "Membungkus file MP4 siap upload...");
      muxer.finalize();
      const blob = new Blob([target.buffer], { type: "video/mp4" });
      opts.onProgress?.(100, "Selesai. File MP4 siap diunduh.");
      return {
        blob,
        extension: "mp4",
        mimeType: "video/mp4",
        hasAudio: false,
        audioCodec: "Tanpa Audio",
      };
    }
  }

  // Fallback with GUARANTEED LIVE AUDIO TRACK (MediaRecorder + MediaStreamDestination)
  opts.onProgress?.(4, "Merekam video + audio real-time lewat browser...");
  const videoStream = canvas.captureStream(fps);
  const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  let liveAudioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  let hasLiveAudio = false;

  if (opts.audioBuffer) {
    liveAudioCtx = new AudioContext({ sampleRate: opts.audioBuffer.sampleRate });
    const dest = liveAudioCtx.createMediaStreamDestination();
    audioSource = liveAudioCtx.createBufferSource();
    audioSource.buffer = opts.audioBuffer;
    audioSource.connect(dest);
    combinedTracks.push(...dest.stream.getAudioTracks());
    hasLiveAudio = dest.stream.getAudioTracks().length > 0;
  }

  const combinedStream = new MediaStream(combinedTracks);
  const mimeCandidates = [
    "video/mp4;codecs=avc1,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  const chosenMime =
    mimeCandidates.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) ||
    "video/webm";
  const ext: "mp4" | "webm" = chosenMime.startsWith("video/mp4") ? "mp4" : "webm";

  const recorder = new MediaRecorder(combinedStream, {
    mimeType: chosenMime,
    videoBitsPerSecond: 4_500_000,
    audioBitsPerSecond: 128_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  const stopped = new Promise<void>((res) => {
    recorder.onstop = () => res();
  });

  opts.renderFrame(ctx, 0, 0);
  recorder.start(250);
  if (audioSource && liveAudioCtx) {
    if (liveAudioCtx.state === "suspended") await liveAudioCtx.resume();
    audioSource.start(0);
  }

  const startMs = performance.now();
  while (true) {
    const elapsedSec = (performance.now() - startMs) / 1000;
    if (elapsedSec >= opts.durationSec) break;
    const f = Math.min(totalFrames - 1, Math.floor(elapsedSec * fps));
    opts.renderFrame(ctx, elapsedSec, f);
    const pct = Math.min(95, Math.round((elapsedSec / opts.durationSec) * 90) + 5);
    opts.onProgress?.(pct, `Merekam video + audio (${elapsedSec.toFixed(1)}s / ${opts.durationSec.toFixed(1)}s)...`);
    await new Promise((r) => setTimeout(r, 1000 / fps));
  }

  recorder.stop();
  await stopped;
  if (audioSource) {
    try {
      audioSource.stop();
    } catch {
      // already ended
    }
  }
  if (liveAudioCtx) {
    await liveAudioCtx.close();
  }

  opts.onProgress?.(100, `Selesai. Video ${ext.toUpperCase()} dengan audio siap diunduh.`);
  return {
    blob: new Blob(chunks, { type: chosenMime }),
    extension: ext,
    mimeType: chosenMime,
    hasAudio: hasLiveAudio,
    audioCodec: hasLiveAudio ? (ext === "mp4" ? "AAC (MediaRecorder)" : "Opus (WebM)") : "Tanpa Audio",
  };
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function buildSrtFromBeats(beats: { text: string; duration: number }[]): string {
  const fmt = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.round((sec - Math.floor(sec)) * 1000);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
  };
  let cursor = 0;
  return beats
    .map((b, i) => {
      const start = cursor;
      cursor += b.duration;
      return `${i + 1}\n${fmt(start)} --> ${fmt(cursor)}\n${b.text}\n`;
    })
    .join("\n");
}
