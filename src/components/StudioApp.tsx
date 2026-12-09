import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  KeyRound,
  Layers,
  Mic,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  getEditorialTotalDuration,
  renderEditorial3DFrame,
} from "../engines/editorial3dRenderer";
import { getMotionDimensions, renderMotionFrame } from "../engines/motionProRenderer";
import { getPodcastTotalDuration, renderPodcastFrame } from "../engines/podcastCartoonRenderer";
import {
  audioBufferToWavBlob,
  decodeUserAudio,
  measureAudioPeak,
  synthesizeMixBuffer,
  type DecodedAudioTrack,
} from "../lib/audioEngine";
import {
  canExport,
  consumeTrialExport,
  loadGeminiKey,
  saveBrand,
  saveGeminiKey,
  validateAndRedeemVoucher,
} from "../lib/license";
import {
  distributeBeatDurations,
  GEMINI_TTS_VOICES,
  generatePodcastDialogueTTS,
} from "../lib/geminiTts";
import { buildSrtFromBeats, exportCanvasVideo, triggerDownload } from "../lib/mp4Exporter";
import {
  AI_BRIDGE_PROMPT,
  DEFAULT_EDITORIAL_PROJECT,
  DEFAULT_MOTION_PROJECT,
  DEFAULT_PODCAST_PROJECT,
  generatePodcastWithGemini,
} from "../lib/presets";
import type {
  AspectRatio,
  BrandKit,
  CartoonSpeaker,
  CutawayProp,
  Editorial3DProject,
  EditorialSceneKind,
  Expression,
  HairStyle,
  LicenseState,
  MotionProject,
  MotionTemplate,
  MusicVibe,
  OutfitStyle,
  PodcastProject,
  StudioTab,
} from "../types";

interface StudioAppProps {
  initialTab: StudioTab;
  brand: BrandKit;
  license: LicenseState;
  onBrandChange: (b: BrandKit) => void;
  onLicenseChange: (l: LicenseState) => void;
  onBackHome: () => void;
  openLicenseSignal: number;
}

const HAIR_OPTIONS: { value: HairStyle; label: string }[] = [
  { value: "classic", label: "Klasik" },
  { value: "spiky", label: "Spiky" },
  { value: "cap", label: "Topi" },
  { value: "peci", label: "Peci" },
  { value: "hijab", label: "Hijab" },
  { value: "bob", label: "Bob" },
  { value: "ponytail", label: "Kuncir" },
  { value: "curly", label: "Keriting" },
  { value: "bald", label: "Botak" },
];

const OUTFIT_OPTIONS: { value: OutfitStyle; label: string }[] = [
  { value: "casual", label: "Kaos" },
  { value: "hoodie", label: "Hoodie" },
  { value: "suit", label: "Jas & Dasi" },
];

const CHARACTER_PRESETS: {
  id: string;
  label: string;
  role: string;
  data: Omit<CartoonSpeaker, "id">;
}[] = [
  {
    id: "raka",
    label: "Host Raka",
    role: "Host · Hoodie",
    data: {
      name: "Host Raka",
      skinColor: "#FDE68A",
      hairStyle: "classic",
      hairColor: "#18181B",
      shirtColor: "#0A58DE",
      glasses: true,
      headset: true,
      beard: false,
      outfit: "hoodie",
    },
  },
  {
    id: "dimas",
    label: "Bang Dimas",
    role: "Komedi · Topi",
    data: {
      name: "Bang Dimas",
      skinColor: "#FCD34D",
      hairStyle: "cap",
      hairColor: "#DC2626",
      shirtColor: "#059669",
      glasses: false,
      headset: false,
      beard: true,
      outfit: "casual",
    },
  },
  {
    id: "nadia",
    label: "Kak Nadia",
    role: "Hijab · Kacamata",
    data: {
      name: "Kak Nadia",
      skinColor: "#F4C29F",
      hairStyle: "hijab",
      hairColor: "#1E3A8A",
      shirtColor: "#334155",
      glasses: true,
      headset: false,
      beard: false,
      outfit: "casual",
    },
  },
  {
    id: "budi",
    label: "Mas Budi",
    role: "Peci · Brewok",
    data: {
      name: "Mas Budi",
      skinColor: "#D99B66",
      hairStyle: "peci",
      hairColor: "#18181B",
      shirtColor: "#059669",
      glasses: false,
      headset: false,
      beard: true,
      outfit: "casual",
    },
  },
  {
    id: "sinta",
    label: "Sinta",
    role: "Kuncir · Headphone",
    data: {
      name: "Sinta",
      skinColor: "#FDE68A",
      hairStyle: "ponytail",
      hairColor: "#4A2C2A",
      shirtColor: "#D97706",
      glasses: false,
      headset: true,
      beard: false,
      outfit: "hoodie",
    },
  },
  {
    id: "pakbos",
    label: "Pak Bos",
    role: "Botak · Jas & Dasi",
    data: {
      name: "Pak Bos",
      skinColor: "#F4C29F",
      hairStyle: "bald",
      hairColor: "#18181B",
      shirtColor: "#07111F",
      glasses: true,
      headset: false,
      beard: true,
      outfit: "suit",
    },
  },
];

const EXPRESSION_OPTIONS: { value: Expression; label: string }[] = [
  { value: "neutral", label: "Santai" },
  { value: "happy", label: "Senang" },
  { value: "laugh", label: "Ngakak" },
  { value: "shock", label: "Kaget" },
  { value: "sweat", label: "Keringat" },
  { value: "angry", label: "Kesal" },
  { value: "smirk", label: "Smirk" },
  { value: "proud", label: "Bangga" },
];

const CUTAWAY_OPTIONS: { value: CutawayProp; label: string }[] = [
  { value: "none", label: "Tanpa Prop" },
  { value: "clock8", label: "Jam 08:00" },
  { value: "coffee", label: "Es Kopi" },
  { value: "broccoli", label: "Brokoli" },
  { value: "money", label: "Uang" },
  { value: "laptop", label: "Laptop" },
  { value: "rocket", label: "Roket" },
];

const VIBE_OPTIONS: { value: MusicVibe; label: string }[] = [
  { value: "comedy", label: "Komedi Ceria" },
  { value: "lofi", label: "Lo-Fi Santai" },
  { value: "newsroom", label: "Berita / Tech" },
  { value: "dramatic", label: "Dramatis" },
  { value: "none", label: "Tanpa BGM" },
];

const MOTION_TEMPLATES: { value: MotionTemplate; label: string }[] = [
  { value: "hook", label: "Hook Statement" },
  { value: "counter", label: "Angka Counter" },
  { value: "bars", label: "Grafik Bar" },
  { value: "compare", label: "Perbandingan" },
  { value: "steps", label: "3 Langkah" },
  { value: "promo", label: "Promo Diskon" },
];

const MOTION_THEME_SWATCHES: {
  id: MotionProject["theme"];
  label: string;
  bg: string;
  accent: string;
}[] = [
  { id: "cream", label: "Naltech Ice", bg: "#F5F8FC", accent: "#0A58DE" },
  { id: "midnight", label: "Naltech Navy", bg: "#07111F", accent: "#38C8FF" },
  { id: "emerald", label: "Hutan Press", bg: "#09211C", accent: "#38C8FF" },
  { id: "cobalt", label: "Biru Kobalt", bg: "#0B1D3A", accent: "#29C5FF" },
];

const SKIN_SWATCHES = ["#FDE68A", "#FCD34D", "#F4C29F", "#D99B66", "#A46B42"];
const HAIR_SWATCHES = ["#18181B", "#4A2C2A", "#DC2626", "#1E3A8A", "#B45309"];
const SHIRT_SWATCHES = ["#0A58DE", "#059669", "#07111F", "#334155", "#0284C7", "#D97706"];
const WALL_SWATCHES = ["#FEF3C7", "#F5F8FC", "#E6EFE9", "#EBF1F8", "#FDE8E8"];
const SCENE_ACCENT_SWATCHES = ["#0A58DE", "#29C5FF", "#10B981", "#D97706", "#6366F1"];

type PodcastSubTab = "script" | "characters" | "audio";
type MotionSubTab = "content" | "style";
type EditorialSubTab = "scenes" | "settings";

export function StudioApp({
  initialTab,
  brand,
  license,
  onBrandChange,
  onLicenseChange,
  onBackHome,
  openLicenseSignal,
}: StudioAppProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [podcast, setPodcast] = useState<PodcastProject>(DEFAULT_PODCAST_PROJECT);
  const [motion, setMotion] = useState<MotionProject>(DEFAULT_MOTION_PROJECT);
  const [editorial, setEditorial] = useState<Editorial3DProject>(DEFAULT_EDITORIAL_PROJECT);
  const [userAudio, setUserAudio] = useState<DecodedAudioTrack | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);

  // Focused inspector state (eliminates endless form-dump sidebar!)
  const [podSubTab, setPodSubTab] = useState<PodcastSubTab>("script");
  const [motSubTab, setMotSubTab] = useState<MotionSubTab>("content");
  const [edSubTab, setEdSubTab] = useState<EditorialSubTab>("scenes");
  const [selectedBeatIdx, setSelectedBeatIdx] = useState(0);
  const [selectedSpeaker, setSelectedSpeaker] = useState<"speakerA" | "speakerB">("speakerA");
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);

  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return true;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [currentTime, setCurrentTime] = useState(0);
  const currentTimeRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [exportStatus, setExportStatus] = useState("");
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);

  // Live preview audio playback (Web Audio API)
  const [previewSoundOn, setPreviewSoundOn] = useState(false);
  const previewAudioCtxRef = useRef<AudioContext | null>(null);
  const previewSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const stopPreviewAudio = useCallback(() => {
    if (previewSourceRef.current) {
      try {
        previewSourceRef.current.stop();
      } catch {
        // already stopped
      }
      previewSourceRef.current.disconnect();
      previewSourceRef.current = null;
    }
    if (previewAudioCtxRef.current) {
      previewAudioCtxRef.current.close().catch(() => {});
      previewAudioCtxRef.current = null;
    }
  }, []);

  const brandDialogRef = useRef<HTMLDialogElement | null>(null);
  const aiDialogRef = useRef<HTMLDialogElement | null>(null);
  const licenseDialogRef = useRef<HTMLDialogElement | null>(null);

  const [voucherEmail, setVoucherEmail] = useState(license.ownerEmail || "");
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherFeedback, setVoucherFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [jsonInput, setJsonInput] = useState("");
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [geminiKey, setGeminiKey] = useState(loadGeminiKey);
  const [geminiTopic, setGeminiTopic] = useState("Drama kerja lembur tapi gaji pas-pasan");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessage, setAiMessage] = useState<{ ok: boolean; msg: string } | null>(null);

  // 2-Speaker Auto-Voiceover (BYO Gemini 2.5 Flash TTS)
  const [voiceA, setVoiceA] = useState("Puck");
  const [voiceB, setVoiceB] = useState("Charon");
  const [ttsBusy, setTtsBusy] = useState(false);
  const [ttsStatus, setTtsStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (openLicenseSignal > 0) {
      licenseDialogRef.current?.showModal();
    }
  }, [openLicenseSignal]);

  const showToast = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
  }, []);

  const totalDuration = useMemo(() => {
    if (activeTab === "podcast") return getPodcastTotalDuration(podcast);
    if (activeTab === "motion") return Math.max(2, motion.duration);
    return getEditorialTotalDuration(editorial);
  }, [activeTab, podcast, motion.duration, editorial]);

  const dimensions = useMemo(() => {
    if (activeTab === "podcast") return { width: 1080, height: 1920 };
    if (activeTab === "motion") return getMotionDimensions(motion.aspect);
    return editorial.aspect === "16:9"
      ? { width: 1920, height: 1080 }
      : { width: 1080, height: 1920 };
  }, [activeTab, motion.aspect, editorial.aspect]);

  const previewDims = useMemo(() => {
    const scale = dimensions.width > 1200 || dimensions.height > 1200 ? 0.5 : 0.75;
    return {
      width: Math.round(dimensions.width * scale),
      height: Math.round(dimensions.height * scale),
    };
  }, [dimensions]);

  // Compute start offsets for clickable NLE timeline blocks
  const podcastTimeline = useMemo(() => {
    let cursor = 0;
    return podcast.beats.map((b, i) => {
      const start = cursor;
      cursor += b.duration;
      const who =
        b.speaker === "A"
          ? podcast.speakerA.name
          : b.speaker === "B"
          ? podcast.speakerB.name
          : "Keduanya";
      return { id: b.id, idx: i, start, duration: b.duration, label: who, preview: b.bubble || b.text };
    });
  }, [podcast.beats, podcast.speakerA.name, podcast.speakerB.name]);

  const editorialTimeline = useMemo(() => {
    let cursor = 0;
    return editorial.scenes.map((s, i) => {
      const start = cursor;
      cursor += s.duration;
      return { id: s.id, idx: i, start, duration: s.duration, label: s.kicker, preview: s.title };
    });
  }, [editorial.scenes]);

  const safeBeatIdx = Math.min(selectedBeatIdx, Math.max(0, podcast.beats.length - 1));
  const activeBeat = podcast.beats[safeBeatIdx] ?? podcast.beats[0];
  const safeSceneIdx = Math.min(selectedSceneIdx, Math.max(0, editorial.scenes.length - 1));
  const activeScene = editorial.scenes[safeSceneIdx] ?? editorial.scenes[0];

  const seekToTime = (sec: number) => {
    const clamped = Math.max(0, Math.min(totalDuration - 0.05, sec));
    currentTimeRef.current = clamped;
    setCurrentTime(clamped);
  };

  const selectPodcastBeat = (idx: number) => {
    setSelectedBeatIdx(idx);
    setPodSubTab("script");
    const seg = podcastTimeline[idx];
    if (seg) seekToTime(seg.start + 0.25);
  };

  const selectEditorialScene = (idx: number) => {
    setSelectedSceneIdx(idx);
    setEdSubTab("scenes");
    const seg = editorialTimeline[idx];
    if (seg) seekToTime(seg.start + 0.35);
  };

  const showTrialWatermark = license.tier !== "pro";

  const drawFrameAt = useCallback(
    (ctx: CanvasRenderingContext2D, tSec: number, w: number, h: number) => {
      if (activeTab === "podcast") {
        renderPodcastFrame(
          ctx,
          podcast,
          brand,
          tSec,
          w,
          h,
          userAudio?.amplitudes30fps ?? null,
          showTrialWatermark
        );
      } else if (activeTab === "motion") {
        renderMotionFrame(ctx, motion, brand, tSec, w, h, showTrialWatermark);
      } else {
        renderEditorial3DFrame(ctx, editorial, brand, tSec, w, h, showTrialWatermark);
      }
    },
    [activeTab, podcast, motion, editorial, brand, userAudio, showTrialWatermark]
  );

  useEffect(() => {
    currentTimeRef.current = 0;
    setCurrentTime(0);
  }, [activeTab]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastMs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastMs) / 1000);
      lastMs = now;
      if (isPlaying && !isExporting) {
        currentTimeRef.current = (currentTimeRef.current + dt) % totalDuration;
        setCurrentTime(currentTimeRef.current);
      }
      drawFrameAt(ctx, currentTimeRef.current, canvas.width, canvas.height);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [drawFrameAt, isPlaying, isExporting, totalDuration]);

  const handleAudioUpload = async (file: File | undefined) => {
    if (!file) return;
    setAudioLoading(true);
    try {
      const decoded = await decodeUserAudio(file);
      setUserAudio(decoded);
      setPodcast((prev) => ({ ...prev, audioFileName: file.name }));
      showToast(
        `Audio "${file.name}" (${decoded.duration.toFixed(1)} detik) aktif. Lip-sync kartun mengikuti suara asli.`
      );
    } catch {
      showToast("Gagal membaca file audio. Pilih file MP3 atau WAV standar lalu coba lagi.", true);
    } finally {
      setAudioLoading(false);
    }
  };

  const getActiveVibe = useCallback((): MusicVibe => {
    if (activeTab === "podcast") return podcast.musicVibe;
    if (activeTab === "motion") return motion.musicVibe;
    return editorial.musicVibe;
  }, [activeTab, podcast.musicVibe, motion.musicVibe, editorial.musicVibe]);

  const getBeatStarts = useCallback((): number[] => {
    if (activeTab === "podcast") return podcastTimeline.map((b) => b.start);
    if (activeTab === "editorial3d") return editorialTimeline.map((s) => s.start);
    return [0];
  }, [activeTab, podcastTimeline, editorialTimeline]);

  // Synchronized live audio preview when user turns sound ON
  useEffect(() => {
    if (!previewSoundOn || !isPlaying || isExporting) {
      stopPreviewAudio();
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const vibe = getActiveVibe();
        if (vibe === "none" && !(activeTab === "podcast" && userAudio?.buffer)) {
          return;
        }
        const buf = await synthesizeMixBuffer({
          durationSec: totalDuration,
          vibe,
          musicVolume: activeTab === "podcast" ? Math.max(0.55, podcast.musicVolume) : 0.65,
          userVoiceBuffer: activeTab === "podcast" ? userAudio?.buffer : null,
          beatStartsSec: getBeatStarts(),
        });
        if (cancelled) return;
        stopPreviewAudio();
        const ctx = new AudioContext({ sampleRate: buf.sampleRate });
        if (ctx.state === "suspended") await ctx.resume();
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(ctx.destination);
        const offset = currentTimeRef.current % totalDuration;
        src.start(0, offset);
        previewAudioCtxRef.current = ctx;
        previewSourceRef.current = src;
      } catch {
        // ignore preview audio failure
      }
    })();
    return () => {
      cancelled = true;
      stopPreviewAudio();
    };
  }, [
    previewSoundOn,
    isPlaying,
    isExporting,
    activeTab,
    totalDuration,
    podcast.musicVolume,
    userAudio,
    getActiveVibe,
    getBeatStarts,
    stopPreviewAudio,
  ]);

  const handleGenerateDialogueTts = async () => {
    if (!geminiKey.trim()) {
      setTtsStatus({
        ok: false,
        msg: "Masukkan Gemini API Key gratis kamu dulu (buat gratis di aistudio.google.com).",
      });
      return;
    }
    setTtsBusy(true);
    setTtsStatus(null);
    saveGeminiKey(geminiKey);
    try {
      const decoded = await generatePodcastDialogueTTS({
        apiKey: geminiKey,
        beats: podcast.beats,
        voiceA,
        voiceB,
      });
      setUserAudio(decoded);
      setPodcast((prev) => ({
        ...prev,
        audioFileName: `Suara AI 2 Karakter (${voiceA} & ${voiceB})`,
        beats: distributeBeatDurations(prev.beats, decoded.duration),
      }));
      setPreviewSoundOn(true);
      seekToTime(0);
      setIsPlaying(true);
      const okMsg = `Suara 2 karakter berhasil dibuat (${decoded.duration.toFixed(1)} detik). Lip-sync & durasi beat otomatis tersinkron.`;
      setTtsStatus({ ok: true, msg: okMsg });
      showToast(okMsg);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal membuat suara dialog. Periksa API Key dan koneksi internet.";
      setTtsStatus({ ok: false, msg });
      showToast(msg, true);
    } finally {
      setTtsBusy(false);
    }
  };

  const handleExportVideo = async () => {
    if (!canExport(license)) {
      licenseDialogRef.current?.showModal();
      showToast("Kuota 3x export gratis sudah habis. Aktivasi Pro Lifetime untuk export tanpa batas.", true);
      return;
    }

    setIsExporting(true);
    setExportPct(1);
    setExportStatus("Menyiapkan audio BGM dan SFX...");
    setToast(null);

    try {
      const vibe = getActiveVibe();
      const shouldIncludeAudio =
        vibe !== "none" || Boolean(activeTab === "podcast" && userAudio?.buffer);
      const audioBuf = shouldIncludeAudio
        ? await synthesizeMixBuffer({
            durationSec: totalDuration,
            vibe,
            musicVolume: activeTab === "podcast" ? Math.max(0.55, podcast.musicVolume) : 0.65,
            userVoiceBuffer: activeTab === "podcast" ? userAudio?.buffer : null,
            beatStartsSec: getBeatStarts(),
          })
        : null;

      const audioPeak = audioBuf ? measureAudioPeak(audioBuf) : 0;

      const res = await exportCanvasVideo({
        width: dimensions.width,
        height: dimensions.height,
        fps: 30,
        durationSec: totalDuration,
        audioBuffer: audioPeak > 0.001 ? audioBuf : null,
        renderFrame: (ctx, tSec) => {
          drawFrameAt(ctx, tSec, dimensions.width, dimensions.height);
        },
        onProgress: (pct, msg) => {
          setExportPct(pct);
          setExportStatus(msg);
        },
      });

      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
      const filename = `animasi-naltech-${activeTab}-${stamp}.${res.extension}`;
      triggerDownload(res.blob, filename);

      const updatedLicense = consumeTrialExport(license);
      onLicenseChange(updatedLicense);

      const sizeMb = (res.blob.size / (1024 * 1024)).toFixed(2);
      const audioTag = res.hasAudio ? `Audio ${res.audioCodec}` : "Tanpa BGM/Audio";
      showToast(`Selesai. ${filename} (${sizeMb} MB · ${audioTag}) sudah diunduh langsung dari browser.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat merender video.";
      showToast(`Export gagal: ${msg}`, true);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportWav = async () => {
    try {
      const audioBuf = await synthesizeMixBuffer({
        durationSec: totalDuration,
        vibe: getActiveVibe(),
        musicVolume: activeTab === "podcast" ? podcast.musicVolume : 0.45,
        userVoiceBuffer: activeTab === "podcast" ? userAudio?.buffer : null,
        beatStartsSec: getBeatStarts(),
      });
      const wav = audioBufferToWavBlob(audioBuf);
      triggerDownload(wav, `animasi-naltech-${activeTab}-audio.wav`);
      showToast("File audio .WAV berhasil diunduh.");
    } catch {
      showToast("Gagal mengekspor audio WAV. Periksa izin audio browser lalu coba lagi.", true);
    }
  };

  const handleExportSrt = () => {
    const srt = buildSrtFromBeats(podcast.beats);
    const blob = new Blob([srt], { type: "text/plain;charset=utf-8" });
    triggerDownload(blob, "animasi-naltech-podcast-subtitle.srt");
    showToast("File subtitle .SRT berhasil diunduh.");
  };

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateAndRedeemVoucher(voucherCode, voucherEmail);
    setVoucherFeedback({ ok: res.ok, msg: res.message });
    if (res.ok && res.state) {
      onLicenseChange(res.state);
      showToast("Lisensi Pro Lifetime aktif. Export sekarang tanpa batas dan tanpa watermark.");
    }
  };

  const handleImportJson = () => {
    if (!jsonInput.trim()) {
      setAiMessage({ ok: false, msg: "Tempel hasil JSON dari AI dulu sebelum merakit timeline." });
      return;
    }
    try {
      const cleaned = jsonInput.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      if (!Array.isArray(parsed.beats) || parsed.beats.length === 0) {
        throw new Error("JSON harus memiliki array 'beats' minimal 1 adegan.");
      }
      setPodcast((prev) => ({
        ...prev,
        title: parsed.title || prev.title,
        beats: parsed.beats.map((b: Record<string, unknown>, i: number) => ({
          id: `json_${Date.now()}_${i}`,
          speaker: b.speaker === "B" || b.speaker === "both" ? b.speaker : "A",
          text: String(b.text || ""),
          bubble: String(b.bubble || ""),
          duration: Math.max(1.5, Math.min(10, Number(b.duration) || 3.5)),
          expressionA: (b.expressionA as Expression) || "happy",
          expressionB: (b.expressionB as Expression) || "neutral",
          cutaway: (b.cutaway as CutawayProp) || "none",
          zoom: Math.max(1, Math.min(1.15, Number(b.zoom) || 1.0)),
        })),
      }));
      setSelectedBeatIdx(0);
      setActiveTab("podcast");
      setAiMessage({ ok: true, msg: `Berhasil merakit ${parsed.beats.length} beat ke Studio Podcast.` });
      showToast(`Timeline Podcast berhasil dirakit (${parsed.beats.length} beat).`);
      aiDialogRef.current?.close();
    } catch (err) {
      setAiMessage({
        ok: false,
        msg:
          err instanceof Error
            ? err.message
            : "Format JSON tidak valid. Pastikan tanda kutip dan kurung kurawal lengkap.",
      });
    }
  };

  const handleGenerateGemini = async () => {
    if (!geminiKey.trim()) {
      setAiMessage({
        ok: false,
        msg: "Masukkan Gemini API Key gratis kamu (dari aistudio.google.com) terlebih dahulu.",
      });
      return;
    }
    setAiBusy(true);
    setAiMessage(null);
    saveGeminiKey(geminiKey);
    try {
      const res = await generatePodcastWithGemini(geminiKey, geminiTopic);
      if (res.beats) {
        setPodcast((prev) => ({
          ...prev,
          title: res.title || prev.title,
          beats: res.beats!,
        }));
        setSelectedBeatIdx(0);
        setActiveTab("podcast");
        setAiMessage({ ok: true, msg: `Berhasil generate ${res.beats.length} beat via Gemini 2.0 Flash.` });
        showToast("Skrip Podcast berhasil dibuat lewat Gemini.");
        aiDialogRef.current?.close();
      }
    } catch (err) {
      setAiMessage({
        ok: false,
        msg:
          err instanceof Error
            ? err.message
            : "Gagal menghubungi Gemini API. Periksa API Key dan koneksi internet.",
      });
    } finally {
      setAiBusy(false);
    }
  };

  const remainingTrials = Math.max(0, license.maxTrials - license.trialsUsed);
  const playheadPct = Math.min(100, Math.max(0, (currentTime / Math.max(0.1, totalDuration)) * 100));
  const activeSpeakerObj = podcast[selectedSpeaker];

  const activeMonitorTitle =
    activeTab === "podcast"
      ? `Beat #${safeBeatIdx + 1}: ${activeBeat.bubble || activeBeat.text.slice(0, 28)}`
      : activeTab === "motion"
      ? `Motion Pro · ${MOTION_TEMPLATES.find((t) => t.value === motion.template)?.label ?? motion.template}`
      : `Scene #${safeSceneIdx + 1}: ${activeScene.kicker}`;

  return (
    <div className="studio-shell">
      <a href="#studio-canvas-stage" className="skip-link">
        Lewati ke monitor preview
      </a>

      {/* FLUSH EDITORIAL TOP BAR */}
      <header className="studio-topbar">
        <div className="studio-brand-group">
          <button
            type="button"
            className="st-icon-text"
            onClick={onBackHome}
            aria-label="Kembali ke beranda"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Beranda</span>
          </button>
          <span className="topbar-divider" aria-hidden="true" />
          <img
            src="/naltech-logo.jpg"
            alt="Logo Naltech"
            width={28}
            height={28}
            className="studio-logo-img"
          />
          <span className="studio-wordmark">Animasi · Naltech</span>
        </div>

        {/* Underline Engine Switcher (no floating pill box) */}
        <nav className="engine-nav" role="tablist" aria-label="Pilih mesin studio">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "podcast"}
            className={`engine-tab ${activeTab === "podcast" ? "active" : ""}`}
            onClick={() => setActiveTab("podcast")}
          >
            <Mic size={15} aria-hidden="true" /> Kartun Podcast
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "motion"}
            className={`engine-tab ${activeTab === "motion" ? "active" : ""}`}
            onClick={() => setActiveTab("motion")}
          >
            <SlidersHorizontal size={15} aria-hidden="true" /> Motion Pro
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "editorial3d"}
            className={`engine-tab ${activeTab === "editorial3d" ? "active" : ""}`}
            onClick={() => setActiveTab("editorial3d")}
          >
            <Layers size={15} aria-hidden="true" /> Explainer 3D
          </button>
        </nav>

        <div className="studio-actions">
          <button
            type="button"
            className="st-btn"
            onClick={() => aiDialogRef.current?.showModal()}
          >
            <Code2 size={14} aria-hidden="true" /> AI Bridge
          </button>
          <button
            type="button"
            className="st-btn"
            onClick={() => brandDialogRef.current?.showModal()}
          >
            <Palette size={14} aria-hidden="true" /> Brand Kit
          </button>
          <button
            type="button"
            className={`tier-status-btn ${license.tier === "pro" ? "pro" : ""}`}
            onClick={() => licenseDialogRef.current?.showModal()}
          >
            <KeyRound size={13} aria-hidden="true" />
            {license.tier === "pro"
              ? "Pro Aktif"
              : `Sisa ${remainingTrials}/${license.maxTrials}`}
          </button>
          <button
            type="button"
            className="btn-export-top"
            disabled={isExporting}
            onClick={handleExportVideo}
          >
            <Download size={15} aria-hidden="true" />
            {isExporting ? `${exportPct}%` : "Export MP4"}
          </button>
        </div>
      </header>

      <h1 className="sr-only">Workspace Animasi · Naltech</h1>

      {/* 3-ZONE EDITORIAL ANIMATION DESK */}
      <div className="studio-workspace">
        {/* LEFT INSPECTOR WITH SUB-TABS (ZERO ENDLESS FORM-DUMP!) */}
        <aside className="studio-inspector" aria-label="Inspektor studio">
          {activeTab === "podcast" && (
            <>
              <div className="inspector-subtabs" role="tablist" aria-label="Bagian Podcast">
                <button
                  type="button"
                  role="tab"
                  aria-selected={podSubTab === "script"}
                  className={`subtab-btn ${podSubTab === "script" ? "active" : ""}`}
                  onClick={() => setPodSubTab("script")}
                >
                  Skrip ({podcast.beats.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={podSubTab === "characters"}
                  className={`subtab-btn ${podSubTab === "characters" ? "active" : ""}`}
                  onClick={() => setPodSubTab("characters")}
                >
                  Karakter
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={podSubTab === "audio"}
                  className={`subtab-btn ${podSubTab === "audio" ? "active" : ""}`}
                  onClick={() => setPodSubTab("audio")}
                >
                  Audio &amp; Set
                </button>
              </div>

              <div className="inspector-scroll">
                {podSubTab === "script" && activeBeat && (
                  <div className="inspector-section">
                    {/* Compact Beat Selector Row */}
                    <div className="selector-head">
                      <span className="inspector-label">Pilih adegan aktif</span>
                      <button
                        type="button"
                        className="st-mini-btn"
                        onClick={() => {
                          const nextIdx = podcast.beats.length;
                          setPodcast((p) => ({
                            ...p,
                            beats: [
                              ...p.beats,
                              {
                                id: `b_${Date.now()}`,
                                speaker: nextIdx % 2 === 0 ? "A" : "B",
                                text: "Tulis dialog lanjutan di sini agar alur obrolan tetap padat.",
                                bubble: "PUNCHLINE!",
                                duration: 3.4,
                                expressionA: "happy",
                                expressionB: "laugh",
                                cutaway: "rocket",
                                zoom: 1.05,
                              },
                            ],
                          }));
                          setSelectedBeatIdx(nextIdx);
                        }}
                      >
                        <Plus size={13} aria-hidden="true" /> Tambah Beat
                      </button>
                    </div>

                    <div className="beat-pill-strip">
                      {podcast.beats.map((b, i) => (
                        <button
                          key={b.id}
                          type="button"
                          aria-pressed={i === safeBeatIdx}
                          className={`beat-selector-pill ${i === safeBeatIdx ? "active" : ""}`}
                          onClick={() => selectPodcastBeat(i)}
                        >
                          <span className="pill-idx">0{i + 1}</span>
                          <span>{b.speaker === "A" ? podcast.speakerA.name : b.speaker === "B" ? podcast.speakerB.name : "Berdua"}</span>
                        </button>
                      ))}
                    </div>

                    <div className="inspector-rule" />

                    {/* Focused Active Beat Editor */}
                    <div className="selector-head">
                      <h2 className="inspector-title">Beat 0{safeBeatIdx + 1}</h2>
                      {podcast.beats.length > 1 && (
                        <button
                          type="button"
                          className="icon-danger-btn"
                          aria-label={`Hapus beat nomor ${safeBeatIdx + 1}`}
                          onClick={() => {
                            setPodcast((p) => ({
                              ...p,
                              beats: p.beats.filter((x) => x.id !== activeBeat.id),
                            }));
                            setSelectedBeatIdx((i) => Math.max(0, i - 1));
                          }}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div className="field">
                      <span className="field-caption">Siapa yang bicara</span>
                      <div className="segmented-3">
                        {(
                          [
                            ["A", podcast.speakerA.name],
                            ["B", podcast.speakerB.name],
                            ["both", "Berdua"],
                          ] as const
                        ).map(([val, lbl]) => (
                          <button
                            key={val}
                            type="button"
                            aria-pressed={activeBeat.speaker === val}
                            className={`seg-btn ${activeBeat.speaker === val ? "active" : ""}`}
                            onClick={() =>
                              setPodcast((p) => ({
                                ...p,
                                beats: p.beats.map((x) =>
                                  x.id === activeBeat.id ? { ...x, speaker: val } : x
                                ),
                              }))
                            }
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="active-beat-text">Teks subtitle</label>
                      <textarea
                        id="active-beat-text"
                        rows={3}
                        value={activeBeat.text}
                        onChange={(e) =>
                          setPodcast((p) => ({
                            ...p,
                            beats: p.beats.map((x) =>
                              x.id === activeBeat.id ? { ...x, text: e.target.value } : x
                            ),
                          }))
                        }
                      />
                    </div>

                    <div className="field-row-2">
                      <div className="field">
                        <label htmlFor="active-beat-bubble">Balon komik</label>
                        <input
                          id="active-beat-bubble"
                          type="text"
                          value={activeBeat.bubble}
                          onChange={(e) =>
                            setPodcast((p) => ({
                              ...p,
                              beats: p.beats.map((x) =>
                                x.id === activeBeat.id ? { ...x, bubble: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="active-beat-dur">Durasi (detik)</label>
                        <input
                          id="active-beat-dur"
                          type="number"
                          min={1.5}
                          max={12}
                          step={0.2}
                          value={activeBeat.duration}
                          onChange={(e) =>
                            setPodcast((p) => ({
                              ...p,
                              beats: p.beats.map((x) =>
                                x.id === activeBeat.id
                                  ? { ...x, duration: Math.max(1.5, Number(e.target.value) || 3) }
                                  : x
                              ),
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="active-beat-prop">Properti cutaway</label>
                      <select
                        id="active-beat-prop"
                        value={activeBeat.cutaway}
                        onChange={(e) =>
                          setPodcast((p) => ({
                            ...p,
                            beats: p.beats.map((x) =>
                              x.id === activeBeat.id
                                ? { ...x, cutaway: e.target.value as CutawayProp }
                                : x
                            ),
                          }))
                        }
                      >
                        {CUTAWAY_OPTIONS.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field-row-2">
                      <div className="field">
                        <label htmlFor="active-beat-exa">Ekspresi {podcast.speakerA.name}</label>
                        <select
                          id="active-beat-exa"
                          value={activeBeat.expressionA}
                          onChange={(e) =>
                            setPodcast((p) => ({
                              ...p,
                              beats: p.beats.map((x) =>
                                x.id === activeBeat.id
                                  ? { ...x, expressionA: e.target.value as Expression }
                                  : x
                              ),
                            }))
                          }
                        >
                          {EXPRESSION_OPTIONS.map((ex) => (
                            <option key={ex.value} value={ex.value}>
                              {ex.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor="active-beat-exb">Ekspresi {podcast.speakerB.name}</label>
                        <select
                          id="active-beat-exb"
                          value={activeBeat.expressionB}
                          onChange={(e) =>
                            setPodcast((p) => ({
                              ...p,
                              beats: p.beats.map((x) =>
                                x.id === activeBeat.id
                                  ? { ...x, expressionB: e.target.value as Expression }
                                  : x
                              ),
                            }))
                          }
                        >
                          {EXPRESSION_OPTIONS.map((ex) => (
                            <option key={ex.value} value={ex.value}>
                              {ex.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {podSubTab === "characters" && (
                  <div className="inspector-section">
                    <div className="segmented-2">
                      <button
                        type="button"
                        aria-pressed={selectedSpeaker === "speakerA"}
                        className={`seg-btn ${selectedSpeaker === "speakerA" ? "active" : ""}`}
                        onClick={() => setSelectedSpeaker("speakerA")}
                      >
                        Kiri: {podcast.speakerA.name}
                      </button>
                      <button
                        type="button"
                        aria-pressed={selectedSpeaker === "speakerB"}
                        className={`seg-btn ${selectedSpeaker === "speakerB" ? "active" : ""}`}
                        onClick={() => setSelectedSpeaker("speakerB")}
                      >
                        Kanan: {podcast.speakerB.name}
                      </button>
                    </div>

                    <div className="field">
                      <span className="field-caption">Preset karakter cepat (1 klik)</span>
                      <div className="preset-char-grid">
                        {CHARACTER_PRESETS.map((preset) => {
                          const isMatch =
                            activeSpeakerObj.name === preset.data.name &&
                            activeSpeakerObj.hairStyle === preset.data.hairStyle;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              aria-pressed={isMatch}
                              className={`preset-char-card ${isMatch ? "active" : ""}`}
                              onClick={() =>
                                setPodcast((p) => ({
                                  ...p,
                                  [selectedSpeaker]: {
                                    ...p[selectedSpeaker],
                                    ...preset.data,
                                  },
                                }))
                              }
                            >
                              <span
                                className="preset-char-dot"
                                style={{
                                  background: preset.data.skinColor,
                                  borderColor: preset.data.shirtColor,
                                }}
                                aria-hidden="true"
                              />
                              <span className="preset-char-text">
                                <strong>{preset.label}</strong>
                                <small>{preset.role}</small>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="inspector-rule" />

                    <div className="field">
                      <label htmlFor="sp-name">Nama karakter</label>
                      <input
                        id="sp-name"
                        type="text"
                        value={activeSpeakerObj.name}
                        onChange={(e) =>
                          setPodcast((p) => ({
                            ...p,
                            [selectedSpeaker]: { ...p[selectedSpeaker], name: e.target.value },
                          }))
                        }
                      />
                    </div>

                    <div className="field">
                      <span className="field-caption">Gaya rambut &amp; tutup kepala</span>
                      <div className="chip-group">
                        {HAIR_OPTIONS.map((h) => (
                          <button
                            key={h.value}
                            type="button"
                            aria-pressed={activeSpeakerObj.hairStyle === h.value}
                            className={`chip-btn ${activeSpeakerObj.hairStyle === h.value ? "active" : ""}`}
                            onClick={() =>
                              setPodcast((p) => ({
                                ...p,
                                [selectedSpeaker]: { ...p[selectedSpeaker], hairStyle: h.value },
                              }))
                            }
                          >
                            {h.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="field">
                      <span className="field-caption">Model pakaian</span>
                      <div className="segmented-3">
                        {OUTFIT_OPTIONS.map((o) => (
                          <button
                            key={o.value}
                            type="button"
                            aria-pressed={(activeSpeakerObj.outfit || "casual") === o.value}
                            className={`seg-btn ${(activeSpeakerObj.outfit || "casual") === o.value ? "active" : ""}`}
                            onClick={() =>
                              setPodcast((p) => ({
                                ...p,
                                [selectedSpeaker]: { ...p[selectedSpeaker], outfit: o.value },
                              }))
                            }
                          >
                            {o.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="field">
                      <span className="field-caption">Warna kulit</span>
                      <div className="swatch-row">
                        {SKIN_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            className={`swatch-dot ${activeSpeakerObj.skinColor.toLowerCase() === hex.toLowerCase() ? "selected" : ""}`}
                            style={{ background: hex }}
                            aria-label={`Pilih warna kulit ${hex}`}
                            onClick={() =>
                              setPodcast((p) => ({
                                ...p,
                                [selectedSpeaker]: { ...p[selectedSpeaker], skinColor: hex },
                              }))
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <div className="field">
                      <span className="field-caption">Warna rambut / topi / peci</span>
                      <div className="swatch-row">
                        {HAIR_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            className={`swatch-dot ${activeSpeakerObj.hairColor.toLowerCase() === hex.toLowerCase() ? "selected" : ""}`}
                            style={{ background: hex }}
                            aria-label={`Pilih warna rambut ${hex}`}
                            onClick={() =>
                              setPodcast((p) => ({
                                ...p,
                                [selectedSpeaker]: { ...p[selectedSpeaker], hairColor: hex },
                              }))
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <div className="field">
                      <span className="field-caption">Warna baju</span>
                      <div className="swatch-row">
                        {SHIRT_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            className={`swatch-dot ${activeSpeakerObj.shirtColor.toLowerCase() === hex.toLowerCase() ? "selected" : ""}`}
                            style={{ background: hex }}
                            aria-label={`Pilih warna baju ${hex}`}
                            onClick={() =>
                              setPodcast((p) => ({
                                ...p,
                                [selectedSpeaker]: { ...p[selectedSpeaker], shirtColor: hex },
                              }))
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <div className="field">
                      <span className="field-caption">Aksesori karakter</span>
                      <div className="check-stack">
                        <label htmlFor="sp-glasses" className="check-row">
                          <input
                            id="sp-glasses"
                            type="checkbox"
                            checked={activeSpeakerObj.glasses}
                            onChange={(e) =>
                              setPodcast((p) => ({
                                ...p,
                                [selectedSpeaker]: { ...p[selectedSpeaker], glasses: e.target.checked },
                              }))
                            }
                          />
                          <span>Pakai kacamata</span>
                        </label>
                        <label htmlFor="sp-headset" className="check-row">
                          <input
                            id="sp-headset"
                            type="checkbox"
                            checked={Boolean(activeSpeakerObj.headset)}
                            onChange={(e) =>
                              setPodcast((p) => ({
                                ...p,
                                [selectedSpeaker]: { ...p[selectedSpeaker], headset: e.target.checked },
                              }))
                            }
                          />
                          <span>Headphone podcast</span>
                        </label>
                        <label htmlFor="sp-beard" className="check-row">
                          <input
                            id="sp-beard"
                            type="checkbox"
                            checked={Boolean(activeSpeakerObj.beard)}
                            onChange={(e) =>
                              setPodcast((p) => ({
                                ...p,
                                [selectedSpeaker]: { ...p[selectedSpeaker], beard: e.target.checked },
                              }))
                            }
                          />
                          <span>Kumis &amp; brewok</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {podSubTab === "audio" && (
                  <div className="inspector-section">
                    {/* Auto-Voiceover 2 Karakter (BYO Gemini TTS) */}
                    <div className="tts-panel">
                      <div className="selector-head">
                        <span className="inspector-label">Suara Dialog AI (2 Karakter)</span>
                        <a
                          href="https://aistudio.google.com/apikey"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-help-link"
                        >
                          Key Gratis
                        </a>
                      </div>

                      <div className="field-row-2">
                        <div className="field">
                          <label htmlFor="tts-voice-a">Suara {podcast.speakerA.name}</label>
                          <select
                            id="tts-voice-a"
                            value={voiceA}
                            onChange={(e) => setVoiceA(e.target.value)}
                          >
                            {GEMINI_TTS_VOICES.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="field">
                          <label htmlFor="tts-voice-b">Suara {podcast.speakerB.name}</label>
                          <select
                            id="tts-voice-b"
                            value={voiceB}
                            onChange={(e) => setVoiceB(e.target.value)}
                          >
                            {GEMINI_TTS_VOICES.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="field">
                        <label htmlFor="tts-gemini-key">Gemini API Key (tersimpan lokal di browser)</label>
                        <input
                          id="tts-gemini-key"
                          type="password"
                          placeholder="AIzaSy..."
                          value={geminiKey}
                          onChange={(e) => {
                            setGeminiKey(e.target.value);
                            saveGeminiKey(e.target.value);
                          }}
                        />
                      </div>

                      <button
                        type="button"
                        className="btn btn-accent"
                        style={{ width: "100%", minHeight: 40 }}
                        disabled={ttsBusy}
                        onClick={handleGenerateDialogueTts}
                      >
                        <Mic size={15} aria-hidden="true" />
                        {ttsBusy
                          ? "Membuat suara 2 karakter..."
                          : "Generate Suara Dialog + Lip-Sync"}
                      </button>

                      {ttsStatus && (
                        <div
                          className={`status-banner ${ttsStatus.ok ? "" : "error"}`}
                          role={ttsStatus.ok ? "status" : "alert"}
                        >
                          <span className="status-banner-body">
                            {ttsStatus.ok ? (
                              <Check size={14} color="#38C8FF" aria-hidden="true" style={{ flexShrink: 0 }} />
                            ) : (
                              <AlertCircle size={14} color="#FF8A8A" aria-hidden="true" style={{ flexShrink: 0 }} />
                            )}
                            <span>{ttsStatus.msg}</span>
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="inspector-rule" />

                    <div className="field">
                      <span className="field-caption">Atau upload rekaman suara sendiri (MP3/WAV)</span>
                      <div className="upload-row">
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: "block", color: "var(--st-ink)", fontSize: 13 }}>
                            {audioLoading
                              ? "Membaca gelombang suara..."
                              : podcast.audioFileName || "Belum ada file audio"}
                          </strong>
                          <span style={{ color: "var(--st-muted)", fontSize: 12 }}>
                            {podcast.audioFileName
                              ? "Mulut karakter bergerak sesuai suara asli."
                              : "Upload MP3/WAV untuk lip-sync otomatis."}
                          </span>
                        </div>
                        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                          <label htmlFor="pod-audio-file" className="st-mini-btn">
                            <Upload size={13} aria-hidden="true" /> Pilih
                            <input
                              id="pod-audio-file"
                              type="file"
                              accept="audio/*"
                              className="sr-only"
                              onChange={(e) => handleAudioUpload(e.target.files?.[0])}
                            />
                          </label>
                          {podcast.audioFileName && (
                            <button
                              type="button"
                              className="icon-danger-btn"
                              aria-label="Hapus audio suara"
                              onClick={() => {
                                setUserAudio(null);
                                setPodcast((p) => ({ ...p, audioFileName: null }));
                              }}
                            >
                              <X size={14} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="pod-bgm">Musik latar bawaan (bebas klaim)</label>
                      <select
                        id="pod-bgm"
                        value={podcast.musicVibe}
                        onChange={(e) =>
                          setPodcast((p) => ({ ...p, musicVibe: e.target.value as MusicVibe }))
                        }
                      >
                        {VIBE_OPTIONS.map((v) => (
                          <option key={v.value} value={v.value}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <span className="field-caption">Warna dinding studio</span>
                      <div className="swatch-row">
                        {WALL_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            className={`swatch-dot ${podcast.backdropColor.toLowerCase() === hex.toLowerCase() ? "selected" : ""}`}
                            style={{ background: hex }}
                            aria-label={`Pilih warna dinding ${hex}`}
                            onClick={() => setPodcast((p) => ({ ...p, backdropColor: hex }))}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="pod-source">Label atribusi atas</label>
                      <input
                        id="pod-source"
                        type="text"
                        value={podcast.sourceAttribution}
                        onChange={(e) =>
                          setPodcast((p) => ({ ...p, sourceAttribution: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === "motion" && (
            <>
              <div className="inspector-subtabs" role="tablist" aria-label="Bagian Motion Pro">
                <button
                  type="button"
                  role="tab"
                  aria-selected={motSubTab === "content"}
                  className={`subtab-btn ${motSubTab === "content" ? "active" : ""}`}
                  onClick={() => setMotSubTab("content")}
                >
                  Konten &amp; Template
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={motSubTab === "style"}
                  className={`subtab-btn ${motSubTab === "style" ? "active" : ""}`}
                  onClick={() => setMotSubTab("style")}
                >
                  Palet &amp; Format
                </button>
              </div>

              <div className="inspector-scroll">
                {motSubTab === "content" && (
                  <div className="inspector-section">
                    <div className="field">
                      <span className="field-caption">Gaya animasi</span>
                      <div className="chip-group">
                        {MOTION_TEMPLATES.map((t) => (
                          <button
                            key={t.value}
                            type="button"
                            aria-pressed={motion.template === t.value}
                            className={`chip-btn ${motion.template === t.value ? "active" : ""}`}
                            onClick={() => setMotion((m) => ({ ...m, template: t.value }))}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="mot-badge">Kicker atas</label>
                      <input
                        id="mot-badge"
                        type="text"
                        value={motion.badge}
                        onChange={(e) => setMotion((m) => ({ ...m, badge: e.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="mot-head">Headline utama</label>
                      <input
                        id="mot-head"
                        type="text"
                        value={motion.headline}
                        onChange={(e) => setMotion((m) => ({ ...m, headline: e.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="mot-sub">Sub-headline</label>
                      <textarea
                        id="mot-sub"
                        rows={2}
                        value={motion.subline}
                        onChange={(e) => setMotion((m) => ({ ...m, subline: e.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="mot-cta">Teks tombol CTA</label>
                      <input
                        id="mot-cta"
                        type="text"
                        value={motion.ctaText}
                        onChange={(e) => setMotion((m) => ({ ...m, ctaText: e.target.value }))}
                      />
                    </div>

                    {motion.template === "promo" && (
                      <div className="field-row-2">
                        <div className="field">
                          <label htmlFor="mot-oldp">Harga coret</label>
                          <input
                            id="mot-oldp"
                            type="text"
                            value={motion.oldPrice}
                            onChange={(e) => setMotion((m) => ({ ...m, oldPrice: e.target.value }))}
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="mot-newp">Harga promo</label>
                          <input
                            id="mot-newp"
                            type="text"
                            value={motion.newPrice}
                            onChange={(e) => setMotion((m) => ({ ...m, newPrice: e.target.value }))}
                          />
                        </div>
                      </div>
                    )}

                    {motion.template === "counter" && (
                      <div className="field-row-3">
                        <div className="field">
                          <label htmlFor="mot-pre">Awalan</label>
                          <input
                            id="mot-pre"
                            type="text"
                            value={motion.counterPrefix}
                            onChange={(e) =>
                              setMotion((m) => ({ ...m, counterPrefix: e.target.value }))
                            }
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="mot-target">Angka</label>
                          <input
                            id="mot-target"
                            type="number"
                            value={motion.counterTarget}
                            onChange={(e) =>
                              setMotion((m) => ({
                                ...m,
                                counterTarget: Number(e.target.value) || 0,
                              }))
                            }
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="mot-suf">Akhiran</label>
                          <input
                            id="mot-suf"
                            type="text"
                            value={motion.counterSuffix}
                            onChange={(e) =>
                              setMotion((m) => ({ ...m, counterSuffix: e.target.value }))
                            }
                          />
                        </div>
                      </div>
                    )}

                    {motion.template === "steps" && (
                      <div className="field">
                        <label htmlFor="mot-steps">Daftar langkah (1 baris per langkah)</label>
                        <textarea
                          id="mot-steps"
                          rows={4}
                          value={motion.steps.join("\n")}
                          onChange={(e) =>
                            setMotion((m) => ({
                              ...m,
                              steps: e.target.value.split("\n").slice(0, 4),
                            }))
                          }
                        />
                      </div>
                    )}
                  </div>
                )}

                {motSubTab === "style" && (
                  <div className="inspector-section">
                    <div className="field">
                      <span className="field-caption">Rasio layar</span>
                      <div className="segmented-3">
                        {(["9:16", "16:9", "1:1"] as AspectRatio[]).map((a) => (
                          <button
                            key={a}
                            type="button"
                            aria-pressed={motion.aspect === a}
                            className={`seg-btn ${motion.aspect === a ? "active" : ""}`}
                            onClick={() => setMotion((m) => ({ ...m, aspect: a }))}
                          >
                            {a}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="field">
                      <span className="field-caption">Palet editorial</span>
                      <div className="theme-swatch-grid">
                        {MOTION_THEME_SWATCHES.map((th) => (
                          <button
                            key={th.id}
                            type="button"
                            aria-pressed={motion.theme === th.id}
                            className={`theme-swatch-card ${motion.theme === th.id ? "active" : ""}`}
                            onClick={() => setMotion((m) => ({ ...m, theme: th.id }))}
                          >
                            <span className="theme-preview-chip" style={{ background: th.bg }}>
                              <span className="theme-preview-bar" style={{ background: th.accent }} />
                            </span>
                            <span>{th.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="field-row-2">
                      <div className="field">
                        <label htmlFor="mot-dur">Durasi (detik)</label>
                        <input
                          id="mot-dur"
                          type="number"
                          min={3}
                          max={15}
                          value={motion.duration}
                          onChange={(e) =>
                            setMotion((m) => ({
                              ...m,
                              duration: Math.max(3, Math.min(15, Number(e.target.value) || 6)),
                            }))
                          }
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="mot-bgm">Musik BGM</label>
                        <select
                          id="mot-bgm"
                          value={motion.musicVibe}
                          onChange={(e) =>
                            setMotion((m) => ({ ...m, musicVibe: e.target.value as MusicVibe }))
                          }
                        >
                          {VIBE_OPTIONS.map((v) => (
                            <option key={v.value} value={v.value}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === "editorial3d" && (
            <>
              <div className="inspector-subtabs" role="tablist" aria-label="Bagian Explainer 3D">
                <button
                  type="button"
                  role="tab"
                  aria-selected={edSubTab === "scenes"}
                  className={`subtab-btn ${edSubTab === "scenes" ? "active" : ""}`}
                  onClick={() => setEdSubTab("scenes")}
                >
                  Adegan ({editorial.scenes.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={edSubTab === "settings"}
                  className={`subtab-btn ${edSubTab === "settings" ? "active" : ""}`}
                  onClick={() => setEdSubTab("settings")}
                >
                  Format &amp; Audio
                </button>
              </div>

              <div className="inspector-scroll">
                {edSubTab === "scenes" && activeScene && (
                  <div className="inspector-section">
                    <div className="selector-head">
                      <span className="inspector-label">Pilih scene aktif</span>
                      <button
                        type="button"
                        className="st-mini-btn"
                        onClick={() => {
                          const nextIdx = editorial.scenes.length;
                          setEditorial((ed) => ({
                            ...ed,
                            scenes: [
                              ...ed.scenes,
                              {
                                id: `e_${Date.now()}`,
                                kind: "timeline",
                                kicker: "POIN BARU",
                                title: "Fakta Penting yang Wajib Diketahui Audiens",
                                detail: "Penjelasan ringkas bergaya broadcast editorial",
                                caption: "Narasi lower-third otomatis tampil di bagian bawah layar.",
                                source: "Catatan Redaksi",
                                accent: "#B83322",
                                duration: 3.8,
                              },
                            ],
                          }));
                          setSelectedSceneIdx(nextIdx);
                        }}
                      >
                        <Plus size={13} aria-hidden="true" /> Tambah Scene
                      </button>
                    </div>

                    <div className="beat-pill-strip">
                      {editorial.scenes.map((sc, i) => (
                        <button
                          key={sc.id}
                          type="button"
                          aria-pressed={i === safeSceneIdx}
                          className={`beat-selector-pill ${i === safeSceneIdx ? "active" : ""}`}
                          onClick={() => selectEditorialScene(i)}
                        >
                          <span className="pill-idx">0{i + 1}</span>
                          <span>{sc.kind}</span>
                        </button>
                      ))}
                    </div>

                    <div className="inspector-rule" />

                    <div className="selector-head">
                      <h2 className="inspector-title">Scene 0{safeSceneIdx + 1}</h2>
                      {editorial.scenes.length > 1 && (
                        <button
                          type="button"
                          className="icon-danger-btn"
                          aria-label={`Hapus scene nomor ${safeSceneIdx + 1}`}
                          onClick={() => {
                            setEditorial((ed) => ({
                              ...ed,
                              scenes: ed.scenes.filter((x) => x.id !== activeScene.id),
                            }));
                            setSelectedSceneIdx((i) => Math.max(0, i - 1));
                          }}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div className="field">
                      <span className="field-caption">Panggung 3D</span>
                      <div className="segmented-3">
                        {(
                          [
                            ["monolith", "Monolith"],
                            ["timeline", "Timeline"],
                            ["compare", "Banding"],
                          ] as const
                        ).map(([val, lbl]) => (
                          <button
                            key={val}
                            type="button"
                            aria-pressed={activeScene.kind === val}
                            className={`seg-btn ${activeScene.kind === val ? "active" : ""}`}
                            onClick={() =>
                              setEditorial((ed) => ({
                                ...ed,
                                scenes: ed.scenes.map((x) =>
                                  x.id === activeScene.id ? { ...x, kind: val as EditorialSceneKind } : x
                                ),
                              }))
                            }
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="field-row-2">
                      <div className="field">
                        <label htmlFor="sc-kicker">Label atas</label>
                        <input
                          id="sc-kicker"
                          type="text"
                          value={activeScene.kicker}
                          onChange={(e) =>
                            setEditorial((ed) => ({
                              ...ed,
                              scenes: ed.scenes.map((x) =>
                                x.id === activeScene.id ? { ...x, kicker: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="sc-dur">Durasi (detik)</label>
                        <input
                          id="sc-dur"
                          type="number"
                          min={2}
                          max={12}
                          step={0.2}
                          value={activeScene.duration}
                          onChange={(e) =>
                            setEditorial((ed) => ({
                              ...ed,
                              scenes: ed.scenes.map((x) =>
                                x.id === activeScene.id
                                  ? { ...x, duration: Math.max(2, Number(e.target.value) || 3.5) }
                                  : x
                              ),
                            }))
                          }
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="sc-title">Judul utama</label>
                      <input
                        id="sc-title"
                        type="text"
                        value={activeScene.title}
                        onChange={(e) =>
                          setEditorial((ed) => ({
                            ...ed,
                            scenes: ed.scenes.map((x) =>
                              x.id === activeScene.id ? { ...x, title: e.target.value } : x
                            ),
                          }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="sc-detail">Detail / sisi kanan</label>
                      <input
                        id="sc-detail"
                        type="text"
                        value={activeScene.detail}
                        onChange={(e) =>
                          setEditorial((ed) => ({
                            ...ed,
                            scenes: ed.scenes.map((x) =>
                              x.id === activeScene.id ? { ...x, detail: e.target.value } : x
                            ),
                          }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="sc-caption">Caption lower-third</label>
                      <textarea
                        id="sc-caption"
                        rows={2}
                        value={activeScene.caption}
                        onChange={(e) =>
                          setEditorial((ed) => ({
                            ...ed,
                            scenes: ed.scenes.map((x) =>
                              x.id === activeScene.id ? { ...x, caption: e.target.value } : x
                            ),
                          }))
                        }
                      />
                    </div>
                    <div className="field">
                      <span className="field-caption">Aksen panggung</span>
                      <div className="swatch-row">
                        {SCENE_ACCENT_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            className={`swatch-dot ${activeScene.accent.toLowerCase() === hex.toLowerCase() ? "selected" : ""}`}
                            style={{ background: hex }}
                            aria-label={`Pilih aksen ${hex}`}
                            onClick={() =>
                              setEditorial((ed) => ({
                                ...ed,
                                scenes: ed.scenes.map((x) =>
                                  x.id === activeScene.id ? { ...x, accent: hex } : x
                                ),
                              }))
                            }
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {edSubTab === "settings" && (
                  <div className="inspector-section">
                    <div className="field">
                      <label htmlFor="ed-series">Judul program</label>
                      <input
                        id="ed-series"
                        type="text"
                        value={editorial.seriesTitle}
                        onChange={(e) =>
                          setEditorial((ed) => ({ ...ed, seriesTitle: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field">
                      <span className="field-caption">Rasio layar</span>
                      <div className="segmented-2">
                        {(["16:9", "9:16"] as const).map((a) => (
                          <button
                            key={a}
                            type="button"
                            aria-pressed={editorial.aspect === a}
                            className={`seg-btn ${editorial.aspect === a ? "active" : ""}`}
                            onClick={() => setEditorial((ed) => ({ ...ed, aspect: a }))}
                          >
                            {a}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="ed-bgm">Musik latar BGM</label>
                      <select
                        id="ed-bgm"
                        value={editorial.musicVibe}
                        onChange={(e) =>
                          setEditorial((ed) => ({
                            ...ed,
                            musicVibe: e.target.value as MusicVibe,
                          }))
                        }
                      >
                        {VIBE_OPTIONS.map((v) => (
                          <option key={v.value} value={v.value}>
                            {v.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </aside>

        {/* RIGHT ZONE: STUDIO MONITOR + DOCKED NLE TIMELINE */}
        <main id="studio-canvas-stage" className="studio-monitor-area">
          {/* Subtle Monitor Strip */}
          <div className="monitor-header">
            <div className="monitor-meta">
              <span className="monitor-spec">
                {dimensions.width}x{dimensions.height} · 30fps
              </span>
              <span className="monitor-title">{activeMonitorTitle}</span>
            </div>
            <div className="monitor-tools">
              <button
                type="button"
                className={`st-mini-btn ${previewSoundOn ? "sound-on" : ""}`}
                aria-pressed={previewSoundOn}
                onClick={() => setPreviewSoundOn((s) => !s)}
              >
                {previewSoundOn ? (
                  <>
                    <Volume2 size={13} aria-hidden="true" /> Suara Aktif
                  </>
                ) : (
                  <>
                    <VolumeX size={13} aria-hidden="true" /> Suara Preview
                  </>
                )}
              </button>
              {activeTab === "podcast" && (
                <button
                  type="button"
                  className="st-mini-btn"
                  disabled={isExporting}
                  onClick={handleExportSrt}
                >
                  <FileText size={13} aria-hidden="true" /> Unduh .SRT
                </button>
              )}
              <button
                type="button"
                className="st-mini-btn"
                disabled={isExporting}
                onClick={handleExportWav}
              >
                <Music size={13} aria-hidden="true" /> Unduh .WAV
              </button>
            </div>
          </div>

          {/* Framed Darkroom Viewport */}
          <div className="monitor-viewport">
            <div className="canvas-matte">
              <canvas
                ref={canvasRef}
                width={previewDims.width}
                height={previewDims.height}
                className="stage-canvas"
                aria-label="Kanvas preview animasi aktif"
              />
            </div>
          </div>

          {/* Docked Bottom NLE Timeline & Transport */}
          <div className="timeline-dock">
            {isExporting && (
              <div className="progress-box" role="status" aria-live="polite">
                <div className="progress-head">
                  <span>{exportStatus}</span>
                  <span>{exportPct}%</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${exportPct}%` }} />
                </div>
              </div>
            )}

            {toast && (
              <div
                className={`status-banner ${toast.isError ? "error" : ""}`}
                role={toast.isError ? "alert" : "status"}
                aria-live="polite"
              >
                <span className="status-banner-body">
                  {toast.isError ? (
                    <AlertCircle size={15} color="#FF8A8A" aria-hidden="true" style={{ flexShrink: 0 }} />
                  ) : (
                    <Check size={15} color="#38C8FF" aria-hidden="true" style={{ flexShrink: 0 }} />
                  )}
                  <span>{toast.msg}</span>
                </span>
                <button
                  type="button"
                  className="status-dismiss"
                  aria-label="Tutup notifikasi"
                  onClick={() => setToast(null)}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="timeline-controls-row">
              <button
                type="button"
                className="play-control"
                aria-label={isPlaying ? "Jeda preview" : "Putar preview"}
                onClick={() => setIsPlaying((p) => !p)}
              >
                {isPlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              </button>

              <span className="time-code">
                {currentTime.toFixed(1)}s / {totalDuration.toFixed(1)}s
              </span>

              <input
                type="range"
                aria-label="Posisi waktu preview"
                className="scrub-slider"
                min={0}
                max={totalDuration}
                step={0.05}
                value={Math.min(totalDuration, currentTime)}
                onChange={(e) => {
                  seekToTime(Number(e.target.value));
                  setIsPlaying(false);
                }}
              />

              <span className="dock-mode-note">
                {license.tier === "pro" ? "Pro Lifetime" : `Trial · Sisa ${remainingTrials}x`}
              </span>
            </div>

            {/* Proportional Interactive Storyboard Track */}
            <div className="nle-track-wrap" aria-label="Timeline adegan">
              <div className="nle-playhead" style={{ left: `${playheadPct}%` }} aria-hidden="true" />
              <div className="nle-blocks">
                {activeTab === "podcast" &&
                  podcastTimeline.map((seg) => (
                    <button
                      key={seg.id}
                      type="button"
                      className={`nle-block ${seg.idx === safeBeatIdx ? "selected" : ""}`}
                      style={{ flexGrow: seg.duration }}
                      onClick={() => selectPodcastBeat(seg.idx)}
                    >
                      <span className="nle-block-top">
                        <span>0{seg.idx + 1} · {seg.label}</span>
                        <span>{seg.duration.toFixed(1)}s</span>
                      </span>
                      <span className="nle-block-sub">{seg.preview}</span>
                    </button>
                  ))}

                {activeTab === "editorial3d" &&
                  editorialTimeline.map((seg) => (
                    <button
                      key={seg.id}
                      type="button"
                      className={`nle-block ${seg.idx === safeSceneIdx ? "selected" : ""}`}
                      style={{ flexGrow: seg.duration }}
                      onClick={() => selectEditorialScene(seg.idx)}
                    >
                      <span className="nle-block-top">
                        <span>0{seg.idx + 1} · {seg.label}</span>
                        <span>{seg.duration.toFixed(1)}s</span>
                      </span>
                      <span className="nle-block-sub">{seg.preview}</span>
                    </button>
                  ))}

                {activeTab === "motion" && (
                  <div className="nle-block selected" style={{ flexGrow: 1, cursor: "default" }}>
                    <span className="nle-block-top">
                      <span>{MOTION_TEMPLATES.find((t) => t.value === motion.template)?.label}</span>
                      <span>{motion.duration.toFixed(1)}s · {motion.aspect}</span>
                    </span>
                    <span className="nle-block-sub">{motion.headline}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* MODAL 1: BRAND KIT */}
      <dialog
        ref={brandDialogRef}
        className="nal-modal"
        aria-labelledby="brand-modal-title"
        onClick={(e) => {
          if (e.target === brandDialogRef.current) brandDialogRef.current.close();
        }}
      >
        <div className="modal-inner">
          <div className="modal-head">
            <h2 id="brand-modal-title">Brand Kit Channel</h2>
            <button
              type="button"
              className="modal-close"
              aria-label="Tutup dialog Brand Kit"
              onClick={() => brandDialogRef.current?.close()}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="modal-sub">
            Atur identitas channel sekali, lalu otomatis tampil di Studio Podcast, Motion Pro, dan
            Explainer 3D.
          </p>
          <div className="field-row-2">
            <div className="field">
              <label htmlFor="bk-name">Nama channel / brand</label>
              <input
                id="bk-name"
                type="text"
                value={brand.channelName}
                onChange={(e) => {
                  const next = { ...brand, channelName: e.target.value };
                  onBrandChange(next);
                  saveBrand(next);
                }}
              />
            </div>
            <div className="field">
              <label htmlFor="bk-handle">Handle watermark (@...)</label>
              <input
                id="bk-handle"
                type="text"
                value={brand.handle}
                onChange={(e) => {
                  const next = { ...brand, handle: e.target.value };
                  onBrandChange(next);
                  saveBrand(next);
                }}
              />
            </div>
          </div>
          <div className="field-row-2">
            <div className="field">
              <label htmlFor="bk-primary">Warna utama</label>
              <input
                id="bk-primary"
                type="color"
                value={brand.primaryColor}
                onChange={(e) => {
                  const next = { ...brand, primaryColor: e.target.value };
                  onBrandChange(next);
                  saveBrand(next);
                }}
              />
            </div>
            <div className="field">
              <label htmlFor="bk-accent">Warna aksen sorotan kata</label>
              <input
                id="bk-accent"
                type="color"
                value={brand.accentColor}
                onChange={(e) => {
                  const next = { ...brand, accentColor: e.target.value };
                  onBrandChange(next);
                  saveBrand(next);
                }}
              />
            </div>
          </div>
          <label htmlFor="bk-show" className="check-row">
            <input
              id="bk-show"
              type="checkbox"
              checked={brand.showHandle}
              onChange={(e) => {
                const next = { ...brand, showHandle: e.target.checked };
                onBrandChange(next);
                saveBrand(next);
              }}
            />
            <span>Tampilkan handle brand di dalam video</span>
          </label>
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => brandDialogRef.current?.close()}
          >
            Simpan &amp; Tutup
          </button>
        </div>
      </dialog>

      {/* MODAL 2: AI SKILL BRIDGE + BYO GEMINI */}
      <dialog
        ref={aiDialogRef}
        className="nal-modal"
        aria-labelledby="ai-modal-title"
        onClick={(e) => {
          if (e.target === aiDialogRef.current) aiDialogRef.current.close();
        }}
      >
        <div className="modal-inner">
          <div className="modal-head">
            <h2 id="ai-modal-title">AI Skill Bridge &amp; BYO Gemini</h2>
            <button
              type="button"
              className="modal-close"
              aria-label="Tutup dialog AI Bridge"
              onClick={() => aiDialogRef.current?.close()}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <p className="modal-sub">
            Rakit skrip kartun otomatis lewat Paste JSON dari ChatGPT atau Claude gratis, atau
            langsung memakai Gemini API Key milikmu sendiri.
          </p>

          <div className="modal-box">
            <div className="selector-head">
              <span className="inspector-label">Cara 1: Paste JSON (Claude / ChatGPT gratis)</span>
              <button
                type="button"
                className="st-mini-btn"
                onClick={() => {
                  navigator.clipboard?.writeText(AI_BRIDGE_PROMPT);
                  setCopiedPrompt(true);
                  setTimeout(() => setCopiedPrompt(false), 2000);
                }}
              >
                {copiedPrompt ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                {copiedPrompt ? "Tersalin" : "Salin Prompt"}
              </button>
            </div>
            <div className="mono-box">{AI_BRIDGE_PROMPT}</div>
            <div className="field">
              <label htmlFor="ai-json-input">Tempel hasil JSON di sini</label>
              <textarea
                id="ai-json-input"
                placeholder='{"title": "Judul Episode", "beats": [...]}'
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
              />
            </div>
            <button type="button" className="btn btn-accent" onClick={handleImportJson}>
              Rakit ke Timeline Podcast
            </button>
          </div>

          <div className="modal-box">
            <span className="inspector-label">Cara 2: Langsung dengan BYO Gemini API Key</span>
            <div className="field">
              <label htmlFor="ai-gem-topic">Topik episode</label>
              <input
                id="ai-gem-topic"
                type="text"
                value={geminiTopic}
                onChange={(e) => setGeminiTopic(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="ai-gem-key">Gemini API Key (hanya disimpan lokal di browsermu)</label>
              <input
                id="ai-gem-key"
                type="password"
                placeholder="AIzaSy..."
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="st-btn"
              disabled={aiBusy}
              onClick={handleGenerateGemini}
            >
              {aiBusy ? "Sedang merakit skrip..." : "Generate via Gemini 2.0 Flash"}
            </button>
          </div>

          {aiMessage && (
            <div className={`status-banner ${aiMessage.ok ? "" : "error"}`} role="status">
              {aiMessage.msg}
            </div>
          )}
        </div>
      </dialog>

      {/* MODAL 3: LICENSE PRO LIFETIME */}
      <dialog
        ref={licenseDialogRef}
        className="nal-modal"
        aria-labelledby="lic-modal-title"
        onClick={(e) => {
          if (e.target === licenseDialogRef.current) licenseDialogRef.current.close();
        }}
      >
        <div className="modal-inner">
          <div className="modal-head">
            <h2 id="lic-modal-title">Aktivasi Lisensi Pro Lifetime</h2>
            <button
              type="button"
              className="modal-close"
              aria-label="Tutup dialog Lisensi Pro"
              onClick={() => licenseDialogRef.current?.close()}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {license.tier === "pro" ? (
            <div className="status-banner" role="status">
              Pro Lifetime aktif untuk {license.ownerEmail} (Kode: <code>{license.licenseCode}</code>).
              Semua export MP4 kini tanpa batas dan tanpa watermark.
            </div>
          ) : (
            <>
              <p className="modal-sub">
                Sekali bayar <strong>Rp49.000</strong> (normal Rp199.000) untuk membuka export MP4
                tanpa batas dan menghapus label preview selamanya.
              </p>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <a
                  href="https://lynk.id/zainalsalamun/jojlqpok5dyn"
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-accent"
                  style={{ flex: 1 }}
                >
                  Beli via Lynk.id (Rp49rb)
                </a>
                <a
                  href="https://clicky.id/zainalsalamun/animasi-naltech-pro-lifetime-studio-video-kartun-podcast-916-lipsync-motion-pro-3d-di-browser"
                  target="_blank"
                  rel="noreferrer"
                  className="st-btn"
                  style={{ flex: 1, minHeight: 44 }}
                >
                  Beli via Clicky.id (Rp49rb)
                </a>
              </div>

              <form onSubmit={handleRedeem} style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                <div className="field">
                  <label htmlFor="lic-email">Email pembelian</label>
                  <input
                    id="lic-email"
                    type="email"
                    required
                    placeholder="email@example.com"
                    value={voucherEmail}
                    onChange={(e) => setVoucherEmail(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="lic-code">Kode lisensi Pro (format: NALA-PRO-XXXX-XX)</label>
                  <input
                    id="lic-code"
                    type="text"
                    required
                    placeholder="NALA-PRO-XXXX-XX"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  />
                </div>
                <button type="submit" className="btn btn-accent">
                  <KeyRound size={15} aria-hidden="true" /> Aktifkan Pro Lifetime Instan
                </button>
              </form>
            </>
          )}

          {voucherFeedback && (
            <div className={`status-banner ${voucherFeedback.ok ? "" : "error"}`} role="status">
              {voucherFeedback.msg}
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
