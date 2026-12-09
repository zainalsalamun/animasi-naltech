import type { BrandKit, LicenseState } from "../types";

const LICENSE_KEY = "animasi_naltech_license_v1";
const BRAND_KEY = "animasi_naltech_brand_v1";
const GEMINI_KEY = "animasi_naltech_gemini_key_v1";

export const DEFAULT_BRAND: BrandKit = {
  channelName: "Channel Kamu",
  handle: "@channelkamu",
  primaryColor: "#2563EB",
  accentColor: "#FACC15",
  showHandle: true,
};

export const DEFAULT_LICENSE: LicenseState = {
  tier: "trial",
  trialsUsed: 0,
  maxTrials: 3,
  licenseCode: null,
  ownerEmail: null,
  activatedAt: null,
};

export function loadLicense(): LicenseState {
  try {
    const raw = localStorage.getItem(LICENSE_KEY);
    if (!raw) return { ...DEFAULT_LICENSE };
    return { ...DEFAULT_LICENSE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_LICENSE };
  }
}

export function saveLicense(state: LicenseState): void {
  localStorage.setItem(LICENSE_KEY, JSON.stringify(state));
}

export function canExport(state: LicenseState): boolean {
  return state.tier === "pro" || state.trialsUsed < state.maxTrials;
}

export function consumeTrialExport(state: LicenseState): LicenseState {
  if (state.tier === "pro") return state;
  const next: LicenseState = { ...state, trialsUsed: state.trialsUsed + 1 };
  saveLicense(next);
  return next;
}

/**
 * Deterministic client-side license voucher check (format: NALA-PRO-XXXX-CC).
 * Ready to be paired with Firebase Auth + Cloud Firestore server verification on production deploy.
 */
function computeCheckDigit(body: string): string {
  let sum = 17;
  for (let i = 0; i < body.length; i++) {
    sum = (sum * 31 + body.charCodeAt(i) * (i + 3)) % 1296;
  }
  return sum.toString(36).toUpperCase().padStart(2, "0");
}

export function generateVoucherCode(seed4: string): string {
  const clean = seed4.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4).padEnd(4, "X");
  const cc = computeCheckDigit(clean);
  return `NALA-PRO-${clean}-${cc}`;
}

export function validateAndRedeemVoucher(
  codeInput: string,
  email: string
): { ok: boolean; message: string; state?: LicenseState } {
  const code = codeInput.trim().toUpperCase();
  const cleanEmail = email.trim();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return { ok: false, message: "Masukkan alamat email pembelian yang valid." };
  }
  const match = /^NALA-PRO-([A-Z0-9]{4})-([A-Z0-9]{2})$/.exec(code);
  if (!match) {
    return {
      ok: false,
      message: "Format kode tidak valid. Contoh format: NALA-PRO-XXXX-XX",
    };
  }
  const [, body, check] = match;
  if (computeCheckDigit(body) !== check) {
    return { ok: false, message: "Kode lisensi tidak dikenali. Periksa kembali kode dari Lynk.id / Clicky.id." };
  }
  const next: LicenseState = {
    tier: "pro",
    trialsUsed: 0,
    maxTrials: 999999,
    licenseCode: code,
    ownerEmail: cleanEmail,
    activatedAt: new Date().toISOString(),
  };
  saveLicense(next);
  return { ok: true, message: "Lisensi Pro Lifetime berhasil diaktifkan! Export MP4 unlimited & tanpa watermark.", state: next };
}

export function loadBrand(): BrandKit {
  try {
    const raw = localStorage.getItem(BRAND_KEY);
    if (!raw) return { ...DEFAULT_BRAND };
    return { ...DEFAULT_BRAND, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_BRAND };
  }
}

export function saveBrand(b: BrandKit): void {
  localStorage.setItem(BRAND_KEY, JSON.stringify(b));
}

export function loadGeminiKey(): string {
  return localStorage.getItem(GEMINI_KEY) || "";
}

export function saveGeminiKey(k: string): void {
  if (!k.trim()) localStorage.removeItem(GEMINI_KEY);
  else localStorage.setItem(GEMINI_KEY, k.trim());
}
