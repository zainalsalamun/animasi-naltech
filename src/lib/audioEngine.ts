import type { MusicVibe } from "../types";

/**
 * Pure Web Audio API 48kHz Procedural BGM + Percussion + SFX Engine & Live Preview Player
 * - 48000 Hz stereo output (universal standard for WebCodecs AAC & Opus muxing)
 * - Clearly audible royalty-free musical arrangements (melody + chords + bass + soft rhythm + SFX)
 * - Extracts real per-frame amplitude envelopes from user-uploaded MP3/WAV for accurate Lip-Sync
 */

export const STUDIO_SAMPLE_RATE = 48000;

export interface DecodedAudioTrack {
  buffer: AudioBuffer;
  amplitudes30fps: number[];
  duration: number;
}

export async function decodeUserAudio(file: File): Promise<DecodedAudioTrack> {
  const arr = await file.arrayBuffer();
  const ctx = new AudioContext({ sampleRate: STUDIO_SAMPLE_RATE });
  try {
    const buffer = await ctx.decodeAudioData(arr.slice(0));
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
    const normalized = amps.map((v) => Math.min(1, (v / peak) * 1.45));
    return { buffer, amplitudes30fps: normalized, duration: buffer.duration };
  } finally {
    await ctx.close();
  }
}

export async function synthesizeMixBuffer(options: {
  durationSec: number;
  vibe: MusicVibe;
  musicVolume: number;
  userVoiceBuffer?: AudioBuffer | null;
  beatStartsSec?: number[];
}): Promise<AudioBuffer> {
  const sampleRate = STUDIO_SAMPLE_RATE;
  const durationSec = Math.max(1, options.durationSec);
  const totalSamples = Math.max(sampleRate, Math.ceil(durationSec * sampleRate));
  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);

  const master = offline.createGain();
  master.gain.value = 0.92;
  master.connect(offline.destination);

  // 1. Mix user voice track if provided
  const hasVoice = Boolean(options.userVoiceBuffer);
  if (options.userVoiceBuffer) {
    const src = offline.createBufferSource();
    src.buffer = options.userVoiceBuffer;
    const voiceGain = offline.createGain();
    voiceGain.gain.value = 1.0;
    src.connect(voiceGain);
    voiceGain.connect(master);
    src.start(0);
  }

  // 2. Synthesize rich, clearly audible royalty-free BGM (auto-ducked under voice)
  if (options.vibe !== "none") {
    const bgmGain = offline.createGain();
    const userLevel = Math.max(0.25, Math.min(1.0, options.musicVolume || 0.65));
    bgmGain.gain.value = hasVoice ? userLevel * 0.34 : Math.max(0.58, userLevel * 0.85);
    bgmGain.connect(master);

    const presets: Record<
      Exclude<MusicVibe, "none">,
      { bpm: number; notes: number[]; bass: number[]; chords: number[][]; wave: OscillatorType }
    > = {
      comedy: {
        bpm: 122,
        notes: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99],
        bass: [130.81, 164.81, 146.83, 196.0],
        chords: [
          [261.63, 329.63, 392.0],
          [220.0, 261.63, 329.63],
          [293.66, 349.23, 440.0],
          [196.0, 246.94, 392.0],
        ],
        wave: "triangle",
      },
      newsroom: {
        bpm: 112,
        notes: [293.66, 349.23, 440.0, 349.23, 261.63, 329.63, 392.0, 440.0],
        bass: [73.42, 73.42, 65.41, 82.41],
        chords: [
          [293.66, 349.23, 440.0],
          [261.63, 329.63, 392.0],
          [220.0, 261.63, 329.63],
          [246.94, 293.66, 392.0],
        ],
        wave: "triangle",
      },
      lofi: {
        bpm: 88,
        notes: [392.0, 493.88, 587.33, 440.0, 349.23, 440.0, 523.25, 392.0],
        bass: [98.0, 87.31, 82.41, 73.42],
        chords: [
          [196.0, 246.94, 293.66],
          [174.61, 220.0, 261.63],
          [164.81, 196.0, 246.94],
          [146.83, 196.0, 220.0],
        ],
        wave: "sine",
      },
      dramatic: {
        bpm: 98,
        notes: [220.0, 261.63, 329.63, 311.13, 220.0, 246.94, 293.66, 329.63],
        bass: [55.0, 55.0, 65.41, 61.74],
        chords: [
          [220.0, 261.63, 329.63],
          [174.61, 220.0, 261.63],
          [196.0, 246.94, 293.66],
          [164.81, 207.65, 246.94],
        ],
        wave: "sawtooth",
      },
    };

    const p = presets[options.vibe];
    const stepSec = 60 / p.bpm / 2;
    const totalSteps = Math.ceil(durationSec / stepSec);

    const lpFilter = offline.createBiquadFilter();
    lpFilter.type = "lowpass";
    lpFilter.frequency.value = options.vibe === "dramatic" ? 1300 : 2400;
    lpFilter.connect(bgmGain);

    // Pre-make a short white-noise buffer for soft rhythmic hi-hat ticks
    const noiseLen = Math.floor(sampleRate * 0.045);
    const noiseBuf = offline.createBuffer(1, noiseLen, sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      nd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (noiseLen * 0.25));
    }

    for (let i = 0; i < totalSteps; i++) {
      const t = i * stepSec;
      if (t >= durationSec) break;

      // Plucky lead melody
      const osc = offline.createOscillator();
      const env = offline.createGain();
      osc.type = p.wave;
      osc.frequency.value = p.notes[i % p.notes.length];
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.36, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.002, t + stepSec * 0.92);
      osc.connect(env);
      env.connect(lpFilter);
      osc.start(t);
      osc.stop(t + stepSec);

      // Warm harmonic pad + bass + soft kick every 4 steps
      if (i % 4 === 0) {
        const barIdx = Math.floor(i / 4);
        const chord = p.chords[barIdx % p.chords.length];
        for (const freq of chord) {
          const cOsc = offline.createOscillator();
          const cEnv = offline.createGain();
          cOsc.type = "sine";
          cOsc.frequency.value = freq;
          cEnv.gain.setValueAtTime(0.0001, t);
          cEnv.gain.linearRampToValueAtTime(0.14, t + 0.05);
          cEnv.gain.exponentialRampToValueAtTime(0.002, t + stepSec * 3.85);
          cOsc.connect(cEnv);
          cEnv.connect(lpFilter);
          cOsc.start(t);
          cOsc.stop(t + stepSec * 4);
        }

        // Deep bass
        const bOsc = offline.createOscillator();
        const bEnv = offline.createGain();
        bOsc.type = "sine";
        bOsc.frequency.value = p.bass[barIdx % p.bass.length];
        bEnv.gain.setValueAtTime(0.0001, t);
        bEnv.gain.linearRampToValueAtTime(0.45, t + 0.02);
        bEnv.gain.exponentialRampToValueAtTime(0.002, t + stepSec * 3.8);
        bOsc.connect(bEnv);
        bEnv.connect(bgmGain);
        bOsc.start(t);
        bOsc.stop(t + stepSec * 4);

        // Soft punch kick
        const kOsc = offline.createOscillator();
        const kEnv = offline.createGain();
        kOsc.type = "sine";
        kOsc.frequency.setValueAtTime(135, t);
        kOsc.frequency.exponentialRampToValueAtTime(44, t + 0.11);
        kEnv.gain.setValueAtTime(0.42, t);
        kEnv.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        kOsc.connect(kEnv);
        kEnv.connect(bgmGain);
        kOsc.start(t);
        kOsc.stop(t + 0.13);
      }

      // Crisp off-beat hi-hat tick
      if (i % 2 === 1) {
        const hSrc = offline.createBufferSource();
        hSrc.buffer = noiseBuf;
        const hFilter = offline.createBiquadFilter();
        hFilter.type = "highpass";
        hFilter.frequency.value = 5200;
        const hGain = offline.createGain();
        hGain.gain.value = 0.11;
        hSrc.connect(hFilter);
        hFilter.connect(hGain);
        hGain.connect(bgmGain);
        hSrc.start(t);
      }
    }
  }

  // 3. Crisp transition pop SFX at scene/beat boundaries
  if (options.beatStartsSec && options.beatStartsSec.length > 0) {
    for (const bt of options.beatStartsSec) {
      if (bt <= 0.05 || bt >= durationSec - 0.1) continue;
      const osc = offline.createOscillator();
      const env = offline.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(280, bt);
      osc.frequency.exponentialRampToValueAtTime(640, bt + 0.09);
      env.gain.setValueAtTime(0.0001, bt);
      env.gain.linearRampToValueAtTime(0.28, bt + 0.015);
      env.gain.exponentialRampToValueAtTime(0.001, bt + 0.12);
      osc.connect(env);
      env.connect(master);
      osc.start(bt);
      osc.stop(bt + 0.13);
    }
  }

  return offline.startRendering();
}

export function measureAudioPeak(buffer: AudioBuffer): number {
  const ch0 = buffer.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < ch0.length; i += 16) {
    const a = Math.abs(ch0[i]);
    if (a > peak) peak = a;
  }
  return peak;
}

export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numCh = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numCh * 2;
  const ab = new ArrayBuffer(44 + length);
  const view = new DataView(ab);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + length, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, length, true);

  const channels = Array.from({ length: numCh }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: "audio/wav" });
}
