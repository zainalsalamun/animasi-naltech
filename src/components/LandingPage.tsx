import { useEffect, useRef, useState } from "react";
import { Check, Menu, Pause, Play, Volume2, X } from "lucide-react";
import { getPodcastTotalDuration, renderPodcastFrame } from "../engines/podcastCartoonRenderer";
import { DEFAULT_BRAND } from "../lib/license";
import { DEFAULT_PODCAST_PROJECT } from "../lib/presets";
import type { LicenseState, StudioTab } from "../types";

interface LandingPageProps {
  license: LicenseState;
  onOpenStudio: (tab?: StudioTab) => void;
  onOpenLicenseModal: () => void;
}

export function LandingPage({
  license,
  onOpenStudio,
  onOpenLicenseModal,
}: LandingPageProps) {
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [heroPlaying, setHeroPlaying] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return true;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const elapsedRef = useRef(0.6);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const handleExclusivePlay = (activeKey: string) => {
    for (const [key, el] of Object.entries(videoRefs.current)) {
      if (key !== activeKey && el && !el.paused) {
        el.pause();
      }
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const canvas = heroCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const totalSec = getPodcastTotalDuration(DEFAULT_PODCAST_PROJECT);
    let rafId = 0;
    let lastMs = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - lastMs) / 1000);
      lastMs = now;
      if (heroPlaying) {
        elapsedRef.current = (elapsedRef.current + dt) % totalSec;
      }
      renderPodcastFrame(
        ctx,
        DEFAULT_PODCAST_PROJECT,
        { ...DEFAULT_BRAND, handle: "@animasi.naltech" },
        elapsedRef.current,
        canvas.width,
        canvas.height,
        null,
        false
      );
      if (heroPlaying) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [heroPlaying]);

  const remainingTrials = Math.max(0, license.maxTrials - license.trialsUsed);

  return (
    <div className="landing-shell">
      <a href="#main-content" className="skip-link">
        Lewati ke konten utama
      </a>

      {/* Header */}
      <header className="site-header">
        <div className="container header-inner">
          <div className="brand-wordmark">
            <img
              src="/naltech-logo.jpg"
              alt="Logo Naltech"
              width={34}
              height={34}
              className="brand-logo-img"
            />
            <span className="brand-name">Animasi · Naltech</span>
          </div>

          <nav className="desktop-nav" aria-label="Navigasi halaman">
            <a href="#contoh-hasil">Contoh Hasil</a>
            <a href="#fitur-studio">Fitur Studio</a>
            <a href="#spesifikasi">Spesifikasi Render</a>
            <a href="#lisensi">Lisensi</a>
          </nav>

          <div className="header-actions">
            <button type="button" className="btn btn-outline" onClick={onOpenLicenseModal}>
              {license.tier === "pro" ? "Pro Aktif" : "Aktivasi Kode Pro"}
            </button>
            <button
              type="button"
              className="btn btn-accent"
              onClick={() => onOpenStudio("podcast")}
            >
              Buka Studio
            </button>
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            <span>{mobileMenuOpen ? "Tutup" : "Menu"}</span>
          </button>
        </div>

        {mobileMenuOpen && (
          <nav id="mobile-nav-drawer" className="mobile-drawer" aria-label="Navigasi mobile">
            <a href="#contoh-hasil" onClick={() => setMobileMenuOpen(false)}>
              Contoh Hasil Asli
            </a>
            <a href="#fitur-studio" onClick={() => setMobileMenuOpen(false)}>
              Fitur Studio
            </a>
            <a href="#spesifikasi" onClick={() => setMobileMenuOpen(false)}>
              Spesifikasi Render
            </a>
            <a href="#lisensi" onClick={() => setMobileMenuOpen(false)}>
              Lisensi Pro Lifetime
            </a>
            <div className="mobile-drawer-actions">
              <button
                type="button"
                className="btn btn-accent"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenStudio("podcast");
                }}
              >
                Buka Studio Sekarang
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLicenseModal();
                }}
              >
                {license.tier === "pro" ? "Status Pro Aktif" : "Aktivasi Kode Pro"}
              </button>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content">
        {/* SECTION 1: Asymmetric Hero */}
        <section className="hero-section">
          <div className="container hero-layout">
            <div className="hero-copy">
              <h1>
                Studio <em>animasi video</em> yang merender MP4 langsung di browsermu.
              </h1>
              <p className="hero-lead">
                Buat klip podcast kartun 9:16 dengan lip-sync audio asli, kinetic motion graphic,
                hingga explainer 3D editorial tanpa menginstal After Effects. Semua proses encode
                berjalan lokal di perangkat kamu tanpa antrean server dan tanpa tagihan bulanan.
              </p>

              <div className="hero-actions">
                <button
                  type="button"
                  className="btn btn-accent btn-lg"
                  onClick={() => onOpenStudio("podcast")}
                >
                  {license.tier === "pro"
                    ? "Buka Studio (Pro Unlimited)"
                    : `Coba Studio Gratis (${remainingTrials}x Export)`}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-lg"
                  onClick={() => onOpenStudio("editorial3d")}
                >
                  Buka Explainer 3D
                </button>
              </div>

              <dl className="hero-facts">
                <div className="hero-fact">
                  <dt>FORMAT OUTPUT</dt>
                  <dd>MP4 H.264 + AAC, WAV audio, dan subtitle SRT</dd>
                </div>
                <div className="hero-fact">
                  <dt>BIAYA SERVER</dt>
                  <dd>Rp0 per bulan karena render 100% lokal di browser</dd>
                </div>
                <div className="hero-fact">
                  <dt>PRIVASI BAHAN</dt>
                  <dd>Audio dan naskah tidak pernah diunggah ke cloud</dd>
                </div>
              </dl>
            </div>

            <div className="hero-rig">
              <div className="phone-bezel">
                <canvas
                  ref={heroCanvasRef}
                  width={540}
                  height={960}
                  aria-label="Preview langsung animasi kartun podcast 9:16 yang dirender di browser"
                />
              </div>
              <div className="rig-controls">
                <span className="rig-meta">1080x1920 · 30fps · Live Canvas</span>
                <button
                  type="button"
                  className="rig-toggle"
                  onClick={() => setHeroPlaying((p) => !p)}
                >
                  {heroPlaying ? (
                    <>
                      <Pause size={14} aria-hidden="true" /> Jeda
                    </>
                  ) : (
                    <>
                      <Play size={14} aria-hidden="true" /> Putar
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Real Exported MP4 Showcase Gallery */}
        <section id="contoh-hasil" className="showcase-section">
          <div className="container">
            <div className="section-header-left">
              <div>
                <span className="section-index">01 / CONTOH HASIL EXPORT ASLI</span>
                <h2 className="section-title">Tonton &amp; dengar hasil MP4 asli dari browser</h2>
              </div>
              <p className="section-intro">
                Ketiga klip di bawah ini adalah file <code>.MP4</code> H.264 + Audio AAC 48kHz asli
                yang dirender langsung dari tombol Export MP4 Animasi · Naltech tanpa aplikasi edit
                tambahan. Klik putar untuk mendengar musik latar dan efek suaranya.
              </p>
            </div>

            <div className="showcase-stage">
              {/* Left Column: Wide 16:9 Explainer 3D + Direct Proof Strip */}
              <div className="showcase-wide-col">
                <article className="demo-card demo-card-wide">
                  <div className="demo-media-frame demo-frame-16x9">
                    <video
                      ref={(el) => {
                        videoRefs.current.editorial3d = el;
                      }}
                      src="/demos/explainer-3d-16x9.mp4"
                      poster="/demos/explainer-3d-poster.jpg"
                      width={1280}
                      height={720}
                      controls
                      playsInline
                      preload="metadata"
                      onPlay={() => handleExclusivePlay("editorial3d")}
                      aria-label="Contoh video MP4 asli Explainer 3D Editorial 16:9 bersuara"
                    />
                  </div>
                  <div className="demo-card-body">
                    <div className="demo-card-meta">
                      <span className="frame-code">STUDIO 03 · EXPLAINER 3D EDITORIAL</span>
                      <span className="demo-audio-tag">
                        <Volume2 size={13} aria-hidden="true" />
                        16:9 · 11.6d · AAC 48kHz
                      </span>
                    </div>
                    <h3>Panggung Monolith 3D, Timeline Pilar &amp; Banding 2 Sisi</h3>
                    <p>
                      Format landscape siap YouTube dan presentasi bisnis lengkap dengan lower-third
                      otomatis serta audio BGM editorial.
                    </p>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => onOpenStudio("editorial3d")}
                    >
                      Edit Template 3D di Studio
                    </button>
                  </div>
                </article>

                <div className="showcase-proof-plate">
                  <div>
                    <span className="proof-kicker">100% RENDER LOKAL · TANPA WATERMARK DI PRO</span>
                    <p>
                      Bukan mockup atau hasil render After Effects. Kamu bisa membuat video dengan
                      kualitas persis seperti ini langsung dari Chrome, Safari, atau Edge.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-accent"
                    onClick={() => onOpenStudio("podcast")}
                  >
                    Coba Export Gratis
                  </button>
                </div>
              </div>

              {/* Right Column: Twin Vertical 9:16 Reels Showcase */}
              <div className="showcase-reels-grid">
                <article className="demo-card demo-card-reel">
                  <div className="demo-media-frame demo-frame-9x16">
                    <video
                      ref={(el) => {
                        videoRefs.current.podcast = el;
                      }}
                      src="/demos/kartun-podcast-9x16.mp4"
                      poster="/demos/kartun-podcast-poster.jpg"
                      width={720}
                      height={1280}
                      controls
                      playsInline
                      preload="metadata"
                      onPlay={() => handleExclusivePlay("podcast")}
                      aria-label="Contoh video MP4 asli Kartun Podcast 9:16 Lip-Sync bersuara"
                    />
                  </div>
                  <div className="demo-card-body">
                    <span className="frame-code">STUDIO 01 · KARTUN PODCAST</span>
                    <h3>Klip 9:16 Lip-Sync + Properti</h3>
                    <span className="demo-spec-line">9:16 · 10.5d · Audio AAC 48kHz</span>
                    <button
                      type="button"
                      className="btn btn-outline btn-block"
                      onClick={() => onOpenStudio("podcast")}
                    >
                      Edit di Kartun Podcast
                    </button>
                  </div>
                </article>

                <article className="demo-card demo-card-reel">
                  <div className="demo-media-frame demo-frame-9x16">
                    <video
                      ref={(el) => {
                        videoRefs.current.motion = el;
                      }}
                      src="/demos/motion-pro-9x16.mp4"
                      poster="/demos/motion-pro-poster.jpg"
                      width={720}
                      height={1280}
                      controls
                      playsInline
                      preload="metadata"
                      onPlay={() => handleExclusivePlay("motion")}
                      aria-label="Contoh video MP4 asli Kinetic Motion Pro 9:16 bersuara"
                    />
                  </div>
                  <div className="demo-card-body">
                    <span className="frame-code">STUDIO 02 · MOTION PRO</span>
                    <h3>Promo &amp; Kinetic Editorial</h3>
                    <span className="demo-spec-line">9:16 · 6.0d · Audio AAC 48kHz</span>
                    <button
                      type="button"
                      className="btn btn-outline btn-block"
                      onClick={() => onOpenStudio("motion")}
                    >
                      Edit di Motion Pro
                    </button>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Flagship Spotlight + Hairline Ledger */}
        <section id="fitur-studio" className="engines-section">
          <div className="container">
            <div className="section-header-left">
              <div>
                <span className="section-index">02 / FITUR STUDIO</span>
                <h2 className="section-title">Tiga studio berbeda dalam satu ruang kerja</h2>
              </div>
              <p className="section-intro">
                Setiap mesin punya renderer kanvas khusus, tata letak safe-zone untuk layar ponsel,
                serta sintesis musik latar bebas klaim hak cipta.
              </p>
            </div>

            {/* Flagship 01: Full-width two-column editorial spread */}
            <article className="flagship-spread">
              <div>
                <span className="frame-code">STUDIO 01 · UNGGULAN</span>
                <h3>Kartun Podcast 9:16 Lip-Sync</h3>
                <p>
                  Ubah potongan obrolan podcast atau rekaman suara MP3/WAV menjadi animasi dua
                  karakter kartun yang mulutnya bergerak mengikuti amplitudo suara sungguhan. Cocok
                  untuk akun klip komedi, opini harian, atau storytelling tanpa tampil wajah.
                </p>
                <button
                  type="button"
                  className="btn btn-ink"
                  onClick={() => onOpenStudio("podcast")}
                >
                  Buka Studio Kartun Podcast
                </button>
              </div>

              <ul className="spec-pills">
                <li>6 preset karakter 1-klik, 9 gaya rambut/tutup kepala (termasuk peci &amp; hijab), dan 3 model pakaian</li>
                <li>Auto-suara dialog 2 karakter via BYO Gemini TTS atau upload MP3/WAV dengan lip-sync 30fps otomatis</li>
                <li>8 ekspresi komedi dan 6 properti cutaway (jam 08:00, es kopi, laptop, roket)</li>
                <li>Caption sorotan per kata di safe-zone TikTok/Reels + ekspor MP4 AAC 48kHz, .WAV, dan .SRT</li>
              </ul>
            </article>

            {/* Supporting Engines 02-04: Hairline Ledger */}
            <div className="engine-ledger">
              <article className="ledger-row">
                <span className="ledger-num">02</span>
                <h3 className="ledger-title">Kinetic Motion Pro</h3>
                <p className="ledger-desc">
                  6 template editorial siap pakai (Hook, Counter, Grafik Bar, Perbandingan, 3
                  Langkah, Promo Diskon) untuk rasio 9:16, 16:9, dan 1:1 dengan 4 palet warna.
                </p>
                <div className="ledger-action">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => onOpenStudio("motion")}
                  >
                    Buka Motion Pro
                  </button>
                </div>
              </article>

              <article className="ledger-row">
                <span className="ledger-num">03</span>
                <h3 className="ledger-title">Explainer 3D Editorial</h3>
                <p className="ledger-desc">
                  Koridor perspektif 3D bergaya ruang redaksi teknologi untuk konten berita, data,
                  dan studi kasus. Mendukung panggung Monolith, Timeline Pilar, dan Banding 2 Sisi.
                </p>
                <div className="ledger-action">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => onOpenStudio("editorial3d")}
                  >
                    Buka Explainer 3D
                  </button>
                </div>
              </article>

              <article className="ledger-row">
                <span className="ledger-num">04</span>
                <h3 className="ledger-title">AI Skill Bridge &amp; Audio Sintesis</h3>
                <p className="ledger-desc">
                  Tempel JSON dari Claude atau ChatGPT versi gratis untuk merakit seluruh adegan
                  otomatis, atau gunakan BYO Gemini API Key. Termasuk generator BGM &amp; SFX .WAV.
                </p>
                <div className="ledger-action">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => onOpenStudio("podcast")}
                  >
                    Coba AI Bridge
                  </button>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 3: Architecture & Verifiable Technical Spec Sheet */}
        <section id="spesifikasi" className="arch-section">
          <div className="container arch-grid">
            <div className="arch-copy">
              <span className="section-index">03 / ARSITEKTUR LOKAL</span>
              <h2 className="section-title">Kenapa bisa sekali bayar tanpa biaya bulanan?</h2>
              <p>
                Mayoritas layanan video online menagih biaya langganan karena menyewa GPU cloud
                setiap kali pengguna menekan tombol export. Animasi · Naltech memindahkan proses
                rendering langsung ke mesin WebCodecs dan Web Audio API di browser perangkat kamu.
              </p>
              <p>
                Hasilnya, video dirender deterministik per frame di perangkatmu sendiri, privasi
                audio tetap terjaga, dan kamu tidak pernah terhalang kuota kredit bulanan.
              </p>
            </div>

            <dl className="spec-table">
              <div className="spec-row">
                <dt>VIDEO ENCODER</dt>
                <dd>WebCodecs H.264 (AVC) dimux ke MP4 via mp4-muxer, fallback otomatis WebM</dd>
              </div>
              <div className="spec-row">
                <dt>AUDIO ENGINE</dt>
                <dd>OfflineAudioContext 48kHz stereo (mixing suara MP3/WAV + BGM + SFX + AAC)</dd>
              </div>
              <div className="spec-row">
                <dt>RESOLUSI</dt>
                <dd>1080x1920 (9:16), 1920x1080 (16:9), dan 1080x1080 (1:1) pada 30fps</dd>
              </div>
              <div className="spec-row">
                <dt>INTEGRASI AI</dt>
                <dd>Paste JSON (ChatGPT/Claude gratis) atau BYO Gemini API Key langsung dari browser</dd>
              </div>
              <div className="spec-row">
                <dt>EKSPOR TAMBAHAN</dt>
                <dd>Unduh trek audio .WAV terpisah dan subtitle .SRT untuk editing lanjutan</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* SECTION 4: Honest 2-Tier Pricing */}
        <section id="lisensi" className="pricing-section">
          <div className="container">
            <div className="section-header-left">
              <div>
                <span className="section-index">04 / LISENSI</span>
                <h2 className="section-title">Uji langsung di perangkatmu sebelum membeli</h2>
              </div>
              <p className="section-intro">
                Tidak perlu daftar akun untuk mencoba. Pastikan kualitas render MP4 berjalan lancar
                di browser kamu dulu, baru aktivasi Pro Lifetime.
              </p>
            </div>

            <div className="pricing-layout">
              <div className="tier-box">
                <span className="tier-label">COBA GRATIS · TANPA LOGIN</span>
                <div className="tier-price-line">
                  <span className="tier-price">Rp0</span>
                </div>
                <p className="tier-summary">
                  Akses penuh ketiga studio untuk menguji lip-sync, editor timeline, dan export MP4
                  langsung di browsermu.
                </p>
                <ul className="tier-features">
                  <li>
                    <Check size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>3x export video MP4 HD gratis</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>Upload MP3/WAV lip-sync, ekspor .SRT dan .WAV</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>AI Skill JSON Bridge dan BYO Gemini API Key</span>
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>Label preview kecil di pojok kanan atas video</span>
                  </li>
                </ul>
                <button
                  type="button"
                  className="btn btn-outline btn-lg"
                  onClick={() => onOpenStudio("podcast")}
                >
                  Buka Studio Gratis
                </button>
              </div>

              <div className="tier-box pro-box">
                <span className="tier-label">PRO LIFETIME · SEKALI BAYAR</span>
                <div className="tier-price-line">
                  <span className="tier-price">Rp29.000</span>
                  <span className="tier-strike">Rp199.000</span>
                </div>
                <p className="tier-summary">
                  Aktivasi instan memakai kode lisensi resmi setelah pembayaran via Lynk.id atau
                  Clicky.id.
                </p>
                <ul className="tier-features">
                  <li>
                    <Check size={16} color="#38C8FF" aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>Export MP4 HD + audio BGM/SFX tanpa batas kuota selamanya</span>
                  </li>
                  <li>
                    <Check size={16} color="#38C8FF" aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>Bebas watermark preview dan tampilkan handle brand kamu sendiri</span>
                  </li>
                  <li>
                    <Check size={16} color="#38C8FF" aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>Boleh digunakan untuk konten monetisasi dan pesanan klien</span>
                  </li>
                  <li>
                    <Check size={16} color="#38C8FF" aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>Redeem kode instan langsung dari dalam studio</span>
                  </li>
                </ul>
                <button
                  type="button"
                  className="btn btn-accent btn-lg"
                  onClick={onOpenLicenseModal}
                >
                  Beli atau Aktivasi Pro Lifetime
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <strong>Animasi · Naltech</strong>, studio animasi browser berbasis WebCodecs dan Web
            Audio API.
          </div>
          <div className="footer-links">
            <a href="https://studio.naltech.web.id/" target="_blank" rel="noreferrer">
              Naltech Studio
            </a>
            <a href="#contoh-hasil">Contoh Hasil</a>
            <a href="#fitur-studio">Fitur Studio</a>
            <a href="#lisensi">Lisensi Pro</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
