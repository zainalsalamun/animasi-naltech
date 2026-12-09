# Animasi · Naltech

Studio animasi video berbasis browser untuk kreator short-form (TikTok, Instagram Reels, YouTube Shorts) dan kebutuhan konten bisnis, dirancang untuk berjalan di **`animasi.naltech.web.id`** sebagai bagian dari ekosistem [Naltech Studio](https://studio.naltech.web.id/).

Seluruh proses komposisi kanvas, sintesis audio, lip-sync, dan encoding **MP4 H.264 + AAC 48kHz** berjalan **100% client-side di browser pengguna** menggunakan WebCodecs API dan Web Audio API, sehingga biaya server render adalah **Rp0/bulan** dan file audio/naskah pengguna tidak pernah diunggah ke server.

---

## Pratinjau Aplikasi (Screenshots)

### Landing Page (`/` — Live Playable 9:16 Canvas)
![Landing Page Animasi Naltech](./docs/screenshots/01-landing-hero.png)

### Studio 1: Kartun Podcast 9:16 (Editor Skrip & Timeline NLE)
![Studio Kartun Podcast Skrip dan Timeline NLE](./docs/screenshots/03-studio-podcast-skrip.png)

### Studio 1: Kustomisasi Karakter (6 Preset, 9 Gaya Rambut/Peci/Hijab, Pakaian & Aksesori)
![Studio Kartun Podcast Kustomisasi Karakter](./docs/screenshots/02-studio-podcast-karakter.png)

### Studio 2: Kinetic Motion Pro (6 Template Editorial, 9:16 / 16:9 / 1:1)
![Studio Kinetic Motion Pro](./docs/screenshots/04-studio-motion-pro.png)

### Studio 3: Explainer 3D Editorial (Monolith, Timeline & Banding 2 Sisi)
![Studio Explainer 3D Editorial](./docs/screenshots/05-studio-explainer-3d.png)

---

## Fitur Utama

### 1. Studio Kartun Podcast 9:16 Lip-Sync
- **6 Preset Karakter 1-Klik:** `Host Raka`, `Bang Dimas`, `Kak Nadia`, `Mas Budi`, `Sinta`, dan `Pak Bos`.
- **Kustomisasi Karakter Lengkap:**
  - 9 gaya rambut & tutup kepala: `Klasik`, `Spiky`, `Topi`, `Peci`, `Hijab`, `Bob`, `Kuncir`, `Keriting`, `Botak`.
  - 3 model pakaian: `Kaos`, `Hoodie`, `Jas & Dasi`.
  - 3 aksesori: `Kacamata`, `Headphone podcast`, `Kumis & brewok`.
  - Palet warna kulit, rambut/topi/peci, baju, dan warna dinding studio.
- **Auto-Suara Dialog 2 Karakter (BYO Gemini 2.5 Flash TTS):**
  - Generate percakapan bahasa Indonesia 2 suara berbeda langsung dari browser menggunakan Gemini API Key milik pengguna sendiri (`Puck`, `Charon`, `Fenrir`, `Kore`, `Aoede`, `Zephyr`).
  - Mendekode audio PCM 24kHz ke stereo 48kHz, mengekstrak amplitudo 30fps untuk lip-sync mulut otomatis, dan menyinkronkan durasi tiap beat secara proporsional.
- **Upload Audio Sendiri (MP3/WAV):** Analisis amplitudo 30fps otomatis untuk lip-sync mengikuti rekaman suara asli.
- **Ekspresi, Properti & Subtitle:** 8 ekspresi komedi (`Santai`, `Senang`, `Ngakak`, `Kaget`, `Keringat`, `Kesal`, `Smirk`, `Bangga`), 6 properti cutaway (`Jam 08:00`, `Es Kopi`, `Brokoli`, `Uang`, `Laptop`, `Roket`), balon komik, caption sorotan per kata di safe-zone 9:16, serta ekspor file `.SRT`.

### 2. Studio Kinetic Motion Pro
- **6 Template Editorial:** `Hook Statement`, `Angka Counter`, `Grafik Bar`, `Perbandingan`, `3 Langkah`, dan `Promo Diskon`.
- **Multi-Rasio:** `9:16` (`1080x1920`), `16:9` (`1920x1080`), dan `1:1` (`1080x1080`) dengan logical scaling 1:1 antara preview dan output Full HD.
- **4 Palet Kurasi:** `Naltech Ice`, `Naltech Navy`, `Hutan Press`, dan `Biru Kobalt`.

### 3. Studio Explainer 3D Editorial
- **3 Panggung 3D Perspektif:** `Monolith`, `Timeline`, dan `Banding` (2 sisi) dengan lower-third broadcast otomatis.
- **Multi-Rasio:** `16:9` (`1920x1080`) dan `9:16` (`1080x1920`) dengan timeline NLE interaktif.

### 4. AI Skill Bridge, Brand Kit, Audio Engine & Export
- **AI Skill Bridge:**
  - *Paste JSON*: salin prompt bawaan ke ChatGPT/Claude gratis lalu tempel hasil JSON untuk merakit timeline Podcast otomatis.
  - *BYO Gemini 2.0 Flash*: generate skrip JSON langsung dari topik di dalam studio.
- **Brand Kit:** simpan nama channel, `@handle` watermark, dan warna sorotan kata secara persisten di browser.
- **Procedural BGM & SFX (`48kHz` Stereo):** 4 vibe musik bebas klaim hak cipta (`Komedi Ceria`, `Lo-Fi Santai`, `Berita / Tech`, `Dramatis`, atau `Tanpa BGM`) dengan auto-ducking di bawah suara dialog, tombol **Suara Preview** real-time, serta ekspor trek `.WAV`.
- **Export MP4 Deterministik:** WebCodecs H.264 + AAC 48kHz (`mp4-muxer`), fallback otomatis ke Opus 48kHz atau `MediaRecorder` live-audio agar video selalu menyertakan trek suara.
- **Trial & Lisensi Pro Lifetime:** 3x export gratis tanpa login (label preview kecil), dan aktivasi instan menggunakan kode voucher format `NALA-PRO-XXXX-CC`.

---

## Spesifikasi Teknis & Tech Stack

| Komponen | Spesifikasi |
|---|---|
| Framework UI | React `18.3.1` + TypeScript `5.7.2` |
| Build Tool | Vite `6.0.3` (Static SPA, bundle gzip ~89 kB) |
| Ikon | `lucide-react` |
| Video Muxer | `mp4-muxer` `5.1.3` + Browser WebCodecs API (`VideoEncoder`, `AudioEncoder`) |
| Video Output | MP4 H.264 (AVC) `30fps` (`1080x1920`, `1920x1080`, `1080x1080`), fallback WebM |
| Audio Output | Stereo `48kHz` AAC-LC (`128 kbps`), fallback Opus / MediaRecorder + ekspor `.WAV` |
| Subtitle Output | SubRip `.SRT` |
| AI Integrasi (BYO Key) | Gemini `2.0-flash` (skrip JSON) & `gemini-2.5-flash-preview-tts` (suara 2 karakter) |
| Penyimpanan State | Browser `localStorage` (Brand Kit, kuota trial/lisensi, BYO Gemini API Key) |
| Biaya Server Render | Rp0/bulan (100% static hosting) |

### Persyaratan Browser & Perangkat
- **Prasyarat Development:** Node.js `>= 18.0.0` dan npm `>= 9.0.0`.
- **Browser Pengguna (Direkomendasikan):** Google Chrome `>= 102`, Microsoft Edge `>= 102`, Brave, Arc, atau Safari `>= 16.4` (mendukung WebCodecs H.264 + AAC secara penuh). Browser lain tetap berjalan melalui fallback `MediaRecorder`.

---

## Struktur Proyek

```text
animasi-naltech/
├── docs/
│   └── screenshots/               # Screenshot resmi Landing & 3 Studio untuk README
├── public/
│   ├── _redirects                 # SPA rewrite untuk Cloudflare Pages / Netlify
│   ├── favicon.svg                # Favicon vektor cadangan
│   └── naltech-logo.jpg           # Logo resmi Naltech (header, studio, favicon)
├── src/
│   ├── components/
│   │   ├── LandingPage.tsx        # Halaman beranda + live playable 9:16 canvas
│   │   └── StudioApp.tsx          # Workspace 3-zone NLE (Inspector, Monitor, Timeline)
│   ├── engines/
│   │   ├── podcastCartoonRenderer.ts  # Renderer Kartun Podcast 9:16 + lip-sync
│   │   ├── motionProRenderer.ts       # Renderer 6 template Kinetic Motion Pro
│   │   └── editorial3dRenderer.ts     # Renderer panggung 3D Editorial + lower-third
│   ├── lib/
│   │   ├── audioEngine.ts         # Sintesis BGM/SFX 48kHz, decoder MP3/WAV, ekspor WAV
│   │   ├── geminiTts.ts           # Integrasi Gemini 2.5 Flash Multi-Speaker TTS + PCM 48kHz
│   │   ├── license.ts             # Trial 3x, validator kode NALA-PRO-XXXX-CC, Brand Kit
│   │   ├── mp4Exporter.ts         # WebCodecs H.264+AAC/Opus exporter + MediaRecorder fallback + SRT
│   │   └── presets.ts             # Data starter 3 studio + prompt AI Bridge + Gemini 2.0 Flash
│   ├── App.tsx                    # Routing antara `/` dan `/studio`
│   ├── main.tsx                   # Entry point React
│   ├── styles.css                 # Design tokens Naltech & layout responsif 3-state
│   └── types.ts                   # Definisi tipe TypeScript
├── DESIGN.md                      # Panduan identitas visual & rasio kontras WCAG AA
├── README_DEPLOY_SUBDOMAIN.md     # Ringkasan singkat deploy subdomain
├── index.html                     # Dokumen HTML utama & Google Fonts
├── package.json                   # Dependensi & script npm
├── tsconfig.json                  # Konfigurasi strict TypeScript
├── vercel.json                    # SPA rewrite untuk Vercel
└── vite.config.ts                 # Konfigurasi Vite
```

---

## Cara Install & Menjalankan Lokal

1. **Clone repository:**
   ```bash
   git clone <URL_REPO_GITHUB_KAMU>
   cd animasi-naltech
   ```

2. **Install dependensi:**
   ```bash
   npm install
   ```

3. **Jalankan server development:**
   ```bash
   npm run dev
   ```
   Buka URL lokal yang tampil di terminal (default `http://localhost:5173`).

4. **Build produksi & uji preview lokal:**
   ```bash
   npm run build
   npm run preview -- --port 4175
   ```
   Perintah `npm run build` menjalankan pengecekan TypeScript (`tsc --noEmit`) lalu membangun static bundle siap deploy di folder `dist/`.

---

## Cara Pakai Fitur AI (BYO Gemini API Key)

Fitur **Generate Skrip (AI Bridge)** dan **Generate Suara Dialog 2 Karakter (Audio & Set)** tidak memerlukan backend server:

1. Buat API Key gratis di [Google AI Studio](https://aistudio.google.com/apikey).
2. Tempel API Key (`AIzaSy...`) di panel **Audio & Set** atau modal **AI Bridge**.
3. API Key hanya disimpan di `localStorage` browser pengguna dan dikirim langsung ke endpoint resmi `generativelanguage.googleapis.com`.

---

## Panduan Deploy ke `animasi.naltech.web.id`

Karena hasil build berupa Static SPA (`dist/`), aplikasi ini dapat di-deploy gratis dengan SSL otomatis tanpa mengganggu `studio.naltech.web.id`:

### Opsi 1: Vercel (Direkomendasikan)
1. Push repository ini ke GitHub.
2. Buka [Vercel](https://vercel.com) -> **Add New Project** -> pilih repository ini (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`). File `vercel.json` sudah otomatis menangani SPA rewrite `/studio`.
3. Masuk **Settings -> Domains** -> tambahkan `animasi.naltech.web.id`.
4. Tambahkan 1 DNS record di panel domain `naltech.web.id`:
   - **Type:** `CNAME`
   - **Name:** `animasi`
   - **Target:** `cname.vercel-dns.com`

### Opsi 2: Cloudflare Pages
1. Hubungkan repository GitHub di **Cloudflare Pages** (`Build command: npm run build`, `Build output directory: dist`). File `public/_redirects` sudah tersedia untuk SPA routing.
2. Masuk **Custom Domains** -> tambahkan `animasi.naltech.web.id` (CNAME & SSL diatur otomatis oleh Cloudflare).

### Opsi 3: Firebase Hosting
```bash
npx -y firebase-tools@latest init hosting
# Pilih public directory: dist
# Configure as a single-page app (rewrite all urls to /index.html): Yes
npx -y firebase-tools@latest deploy --only hosting
```
Lalu tambahkan custom domain `animasi.naltech.web.id` di Firebase Console -> **Hosting**.

---

## Generate Kode Lisensi Pro (`NALA-PRO-XXXX-CC`)

Untuk membuat batch kode lisensi valid bagi pembeli Pro Lifetime (misalnya lewat Lynk.id atau Clicky.id), jalankan perintah berikut di terminal lokal:

```bash
node -e '
function cc(body) {
  let sum = 17;
  for (let i = 0; i < body.length; i++) sum = (sum * 31 + body.charCodeAt(i) * (i + 3)) % 1296;
  return sum.toString(36).toUpperCase().padStart(2, "0");
}
for (let i = 1; i <= 20; i++) {
  const seed = ("NL" + String(i).padStart(2, "0")).toUpperCase();
  console.log(`NALA-PRO-${seed}-${cc(seed)}`);
}
'
```

*(Untuk skala lanjutan dengan proteksi single-device/multi-device binding, modul `src/lib/license.ts` dirancang modular agar mudah disambungkan ke Firebase Auth dan Cloud Firestore.)*

---

## Agent Skills yang Digunakan

Pengembangan antarmuka, standar aksesibilitas, dan mesin animasi proyek ini memanfaatkan beberapa Agent Skills berikut:

| Skill | Sumber / Cakupan | Peran di Proyek Ini |
|---|---|---|
| **Anti-Slop (`antislop`)** | [`miqdadbadjuber/anti-slop`](https://github.com/miqdadbadjuber/anti-slop) (`antislop`, `antislop-ui`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile`) | Menyusun `DESIGN.md`, menerapkan struktur 3-zone NLE desk non-template, menghapus pola UI/copy generik (eyebrow pill, blueprint grid, glow orb, tinted alert wash, em dash), mengecek kontras WCAG AA via `contrast-check.py`, reflow responsif 3-state (`1440px`/`768px`/`390px`), dan delivery gate R-35. |
| **Modern Web Guidance** | Plugin `modern-web-guidance` | Praktik HTML/CSS & Web API modern: native `<dialog>` dengan light-dismiss & `Escape`, semantic landmarks, aksesibilitas keyboard (`:focus-visible`, `prefers-reduced-motion`), serta penggunaan WebCodecs & Web Audio API. |
| **Referensi Motion & Kartun** | `nalaton-podcast-animator`, `remotion-motion-graphics`, `bang-motion` | Acuan arah gerak dan komposisi kanvas: karakter kartun podcast 9:16 lip-sync, caption sorotan per kata di safe-zone TikTok/Reels, properti cutaway komik, dan prinsip easing non-linear (anti gaya slide PPT). |

---

## Identitas Visual & Standar Kualitas

Panduan warna resmi Naltech (`#07111F`, `#0A58DE`, `#38C8FF`, `#F5F8FC`), tipografi (`Fraunces`, `Plus Jakarta Sans`, `IBM Plex Mono`), serta verifikasi rasio kontras WCAG AA didokumentasikan lengkap di [DESIGN.md](DESIGN.md).
