import type { Editorial3DProject, MotionProject, PodcastProject } from "../types";

export const DEFAULT_PODCAST_PROJECT: PodcastProject = {
  title: "Tidur Jam 8 Pagi?!",
  sourceAttribution: "Klip Podcast Komedi · @channelkamu",
  backdropColor: "#FEF3C7",
  deskColor: "#78350F",
  speakerA: {
    id: "A",
    name: "Host Raka",
    skinColor: "#FDE68A",
    hairStyle: "classic",
    hairColor: "#18181B",
    shirtColor: "#1D4ED8",
    glasses: true,
  },
  speakerB: {
    id: "B",
    name: "Bang Dimas",
    skinColor: "#FCD34D",
    hairStyle: "cap",
    hairColor: "#DC2626",
    shirtColor: "#059669",
    glasses: false,
  },
  beats: [
    {
      id: "b1",
      speaker: "A",
      text: "Seriusan Bang, emang bisa tidur jam 8 pagi pas matahari udah terang banget?!",
      bubble: "TIDUR JAM 8 PAGI?!",
      duration: 3.6,
      expressionA: "shock",
      expressionB: "smirk",
      cutaway: "clock8",
      zoom: 1.06,
    },
    {
      id: "b2",
      speaker: "B",
      text: "Tenang aja Bro, gue udah 10 tahun latihan begadang demi ngedit konten!",
      bubble: "LATIHAN 10 TAHUN!",
      duration: 3.4,
      expressionA: "sweat",
      expressionB: "proud",
      cutaway: "coffee",
      zoom: 1.0,
    },
    {
      id: "b3",
      speaker: "A",
      text: "Pantesan es kopi di meja udah kayak infus... sehari minum berapa gelas tuh?!",
      bubble: "INFUS ES KOPI!!",
      duration: 3.5,
      expressionA: "laugh",
      expressionB: "laugh",
      cutaway: "coffee",
      zoom: 1.08,
    },
  ],
  musicVibe: "comedy",
  musicVolume: 0.35,
  audioFileName: null,
};

export const DEFAULT_MOTION_PROJECT: MotionProject = {
  template: "promo",
  aspect: "9:16",
  theme: "cream",
  badge: "TANPA AFTER EFFECTS · RENDER LOKAL",
  headline: "Bikin Video Animasi Dalam 3 Menit",
  highlightWord: "3 Menit",
  subline: "Render MP4 Full HD langsung dari browser tanpa langganan bulanan.",
  ctaText: "Coba Studio Gratis",
  duration: 6,
  counterTarget: 30,
  counterPrefix: "",
  counterSuffix: " FPS HD",
  compareLeftTitle: "Cara Lama",
  compareLeftItems: [
    "Bayar langganan render cloud tiap bulan",
    "Edit manual berjam-jam di software berat",
    "Tunggu antrean server saat jam sibuk",
  ],
  compareRightTitle: "Animasi · Naltech",
  compareRightItems: [
    "Sekali bayar, render lokal langsung di browser",
    "Template siap pakai & lip-sync otomatis",
    "Ekspor MP4 jernih siap upload TikTok & Reels",
  ],
  bars: [
    { label: "Kartun Podcast 9:16", value: 94, color: "#0A58DE" },
    { label: "Explainer 3D News", value: 86, color: "#0284C7" },
    { label: "Kinetic Motion Pro", value: 78, color: "#059669" },
    { label: "Slide Statis Biasa", value: 31, color: "#64748B" },
  ],
  steps: [
    "Pilih studio lalu isi naskah atau upload audio",
    "Atur karakter, ekspresi, warna, dan musik latar",
    "Klik Export MP4 dan simpan langsung ke perangkat",
  ],
  oldPrice: "Rp199.000",
  newPrice: "Rp49.000",
  musicVibe: "lofi",
};

export const DEFAULT_EDITORIAL_PROJECT: Editorial3DProject = {
  aspect: "16:9",
  seriesTitle: "3D Tech & News Brief",
  scenes: [
    {
      id: "e1",
      kind: "monolith",
      kicker: "RINGKASAN TEKNOLOGI",
      title: "100% Lokal",
      detail: "Browser WebCodecs kini render MP4 tanpa server cloud",
      caption: "Kreator bisa merender video animasi HD langsung dari browser perangkat sendiri.",
      source: "Spesifikasi WebCodecs W3C",
      accent: "#0A58DE",
      duration: 3.8,
    },
    {
      id: "e2",
      kind: "timeline",
      kicker: "EFISIENSI PRODUKSI",
      title: "Render lokal memangkas biaya server bulanan ke Rp0",
      detail: "Hardware encoding perangkat & Web Audio API menggantikan antrean render cloud",
      caption: "File audio dan naskah tetap berada di perangkat pengguna tanpa diunggah ke server.",
      source: "Arsitektur Client-Side",
      accent: "#29C5FF",
      duration: 4.0,
    },
    {
      id: "e3",
      kind: "compare",
      kicker: "PERBANDINGAN ALUR",
      title: "Render Cloud Berlangganan & Kuota Kredit",
      detail: "Render Lokal Unlimited + BYO API Key",
      caption: "Produksi konten harian tetap stabil tanpa batasan kredit render bulanan.",
      source: "Ringkasan",
      accent: "#10B981",
      duration: 3.8,
      leftLabel: "MODEL LAMA",
      rightLabel: "ANIMASI · NALTECH",
    },
  ],
  musicVibe: "newsroom",
};

export const AI_BRIDGE_PROMPT = `Buatkan skrip animasi Podcast Kartun 9:16 lucu & padat (durasi ~15 detik, 4 beat) dalam format JSON murni TANPA penjelasan tambahan:
{
  "title": "Judul Singkat",
  "beats": [
    {
      "speaker": "A",
      "text": "Kalimat dialog maksimal 14 kata agar enak dibaca di HP",
      "bubble": "TEKS KOMIK 2-3 KATA",
      "duration": 3.5,
      "expressionA": "shock",
      "expressionB": "smirk",
      "cutaway": "coffee",
      "zoom": 1.06
    }
  ]
}
Pilihan expressionA/expressionB: neutral, happy, laugh, shock, sweat, angry, smirk, proud.
Pilihan cutaway: none, clock8, coffee, broccoli, money, laptop, rocket.
Topik: [TULIS TOPIK KAMU DI SINI]`;

export async function generatePodcastWithGemini(
  apiKey: string,
  topic: string
): Promise<Partial<PodcastProject>> {
  const prompt = AI_BRIDGE_PROMPT.replace("[TULIS TOPIK KAMU DI SINI]", topic);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 140)}`);
  }
  const data = await res.json();
  const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  const cleaned = rawText.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed.beats) || parsed.beats.length === 0) {
    throw new Error("Respons AI tidak mengandung array beats.");
  }
  return {
    title: parsed.title || topic,
    beats: parsed.beats.map((b: Record<string, unknown>, i: number) => ({
      id: `ai_${Date.now()}_${i}`,
      speaker: b.speaker === "B" || b.speaker === "both" ? b.speaker : "A",
      text: String(b.text || ""),
      bubble: String(b.bubble || ""),
      duration: Math.max(1.5, Math.min(10, Number(b.duration) || 3.5)),
      expressionA: (b.expressionA as PodcastProject["beats"][0]["expressionA"]) || "happy",
      expressionB: (b.expressionB as PodcastProject["beats"][0]["expressionB"]) || "neutral",
      cutaway: (b.cutaway as PodcastProject["beats"][0]["cutaway"]) || "none",
      zoom: Math.max(1, Math.min(1.15, Number(b.zoom) || 1.0)),
    })),
  };
}
