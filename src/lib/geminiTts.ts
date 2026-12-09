import { STUDIO_SAMPLE_RATE, type DecodedAudioTrack } from "./audioEngine";
import type { PodcastBeat } from "../types";

export interface GeminiVoiceOption {
  id: string;
  label: string;
}

export const GEMINI_TTS_VOICES: GeminiVoiceOption[] = [
  { id: "Puck", label: "Puck (Pria · Ceria)" },
  { id: "Charon", label: "Charon (Pria · Berat)" },
  { id: "Fenrir", label: "Fenrir (Pria · Tegas)" },
  { id: "Kore", label: "Kore (Wanita · Jelas)" },
  { id: "Aoede", label: "Aoede (Wanita · Hangat)" },
  { id: "Zephyr", label: "Zephyr (Wanita · Cepat)" },
];

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function extractAmplitudes30fps(buffer: AudioBuffer): number[] {
  const fps = 30;
  const totalFrames = Math.max(1, Math.ceil(buffer.duration * fps));
  const ch0 = buffer.getChannelData(0);
  const samplesPerFrame = Math.max(1, Math.floor(buffer.sampleRate / fps));
  const amps: number[] = [];
  let peak = 0.001;
  for (let f = 0; f < totalFrames; f++) {
    const start = f * samplesPerFrame;
    const end = Math.min(ch0.length, start + samplesPerFrame);
    let sumSq = 0;
    for (let i = start; i < end; i++) {
      sumSq += ch0[i] * ch0[i];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - start));
    if (rms > peak) peak = rms;
    amps.push(rms);
  }
  return amps.map((v) => Math.min(1, (v / peak) * 1.45));
}

/**
 * Decodes raw 16-bit little-endian PCM (e.g. audio/L16;codec=pcm;rate=24000)
 * or encoded WAV/MP3 from Gemini TTS into a 48kHz stereo AudioBuffer + 30fps lip-sync envelope.
 */
export async function decodeGeminiAudioPayload(
  base64Data: string,
  mimeType: string
): Promise<DecodedAudioTrack> {
  const bytes = base64ToBytes(base64Data);
  const lower = (mimeType || "").toLowerCase();

  if (lower.includes("pcm") || lower.includes("l16") || lower === "") {
    const rateMatch = /rate=(\d+)/.exec(lower);
    const srcRate = rateMatch ? Number(rateMatch[1]) : 24000;
    const sampleCount = Math.floor(bytes.byteLength / 2);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const mono = new Float32Array(sampleCount);
    for (let i = 0; i < sampleCount; i++) {
      mono[i] = view.getInt16(i * 2, true) / 32768;
    }

    // Resample cleanly to 48kHz stereo via OfflineAudioContext for exact WebCodecs AAC muxing
    const durationSec = Math.max(0.2, sampleCount / srcRate);
    const targetLen = Math.ceil(durationSec * STUDIO_SAMPLE_RATE);
    const offline = new OfflineAudioContext(2, targetLen, STUDIO_SAMPLE_RATE);
    const srcBuf = offline.createBuffer(1, sampleCount, srcRate);
    srcBuf.copyToChannel(mono, 0);

    const src = offline.createBufferSource();
    src.buffer = srcBuf;
    src.connect(offline.destination);
    src.start(0);

    const rendered = await offline.startRendering();
    return {
      buffer: rendered,
      amplitudes30fps: extractAmplitudes30fps(rendered),
      duration: rendered.duration,
    };
  }

  // Fallback for container audio formats (WAV/MP3/OGG)
  const ctx = new AudioContext({ sampleRate: STUDIO_SAMPLE_RATE });
  try {
    const ab = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(ab).set(bytes);
    const buf = await ctx.decodeAudioData(ab);
    return {
      buffer: buf,
      amplitudes30fps: extractAmplitudes30fps(buf),
      duration: buf.duration,
    };
  } finally {
    await ctx.close();
  }
}

/**
 * Proportionally syncs Podcast beat durations to match generated TTS total duration
 * weighted by each beat's word count so lip-sync & captions stay aligned to the end.
 */
export function distributeBeatDurations(beats: PodcastBeat[], totalAudioSec: number): PodcastBeat[] {
  if (beats.length === 0 || totalAudioSec <= 0.5) return beats;
  const weights = beats.map((b) => Math.max(3, b.text.trim().split(/\s+/).filter(Boolean).length));
  const sumW = weights.reduce((a, b) => a + b, 0);
  return beats.map((b, i) => {
    const dur = Math.max(1.4, Number(((weights[i] / sumW) * totalAudioSec).toFixed(2)));
    return { ...b, duration: dur };
  });
}

/**
 * Calls Gemini 2.5 Flash Preview Multi-Speaker TTS directly from the user's browser (BYO API Key).
 * Server cost: Rp0. Supports Indonesian natural expressive 2-speaker podcast dialogue.
 */
export async function generatePodcastDialogueTTS(options: {
  apiKey: string;
  beats: PodcastBeat[];
  voiceA: string;
  voiceB: string;
  styleDirection?: string;
}): Promise<DecodedAudioTrack> {
  const cleanKey = options.apiKey.trim();
  if (!cleanKey) {
    throw new Error("Masukkan Gemini API Key gratis kamu dulu (dari aistudio.google.com).");
  }
  if (options.beats.length === 0) {
    throw new Error("Tambahkan minimal 1 beat dialog sebelum membuat suara.");
  }

  const scriptLines = options.beats
    .map((b) => {
      const who = b.speaker === "B" ? "SpeakerB" : "SpeakerA";
      return `${who}: ${b.text.trim()}`;
    })
    .join("\n");

  const styleNote =
    options.styleDirection?.trim() ||
    "Bacakan dialog podcast bahasa Indonesia berikut secara natural, ekspresif, santai, dan bertempo cepat seperti klip TikTok/Reels:";

  const promptText = `${styleNote}\n\n${scriptLines}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(cleanKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: promptText }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              {
                speaker: "SpeakerA",
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: options.voiceA || "Puck" },
                },
              },
              {
                speaker: "SpeakerB",
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: options.voiceB || "Charon" },
                },
              },
            ],
          },
        },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 400 || res.status === 403) {
      throw new Error(`Gemini API Key ditolak atau kuota tidak aktif (${res.status}). Periksa key di aistudio.google.com.`);
    }
    if (res.status === 429) {
      throw new Error("Batas request gratis Gemini TTS tercapai. Tunggu 1 menit lalu coba lagi.");
    }
    throw new Error(`Gemini TTS error (${res.status}): ${errText.slice(0, 140)}`);
  }

  const data = await res.json();
  const parts: Array<{ inlineData?: { data?: string; mimeType?: string } }> =
    data?.candidates?.[0]?.content?.parts || [];
  const audioPart = parts.find((p) => p?.inlineData?.data);
  if (!audioPart?.inlineData?.data) {
    throw new Error("Respons Gemini TTS tidak berisi data audio. Coba ulangi dengan teks lebih singkat.");
  }

  return decodeGeminiAudioPayload(
    audioPart.inlineData.data,
    audioPart.inlineData.mimeType || "audio/L16;codec=pcm;rate=24000"
  );
}
