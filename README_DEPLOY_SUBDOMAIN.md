# Animasi · Naltech (`animasi.naltech.web.id`)

Studio animasi video 100% client-side di browser untuk **Kartun Podcast 9:16 Lip-Sync**, **Kinetic Motion Pro (Anti-Slop)**, dan **Explainer 3D Editorial** — dibangun dengan React + TypeScript + Vite + WebCodecs (`mp4-muxer`) + Web Audio API.

**Biaya Server Render: Rp0/bulan** (semua render H.264 + AAC berjalan langsung di perangkat pengguna).

---

## 1. Jalankan Lokal & Build Produksi

```bash
npm install
npm run dev      # preview development
npm run build    # hasil static bundle siap upload ada di folder dist/
```

---

## 2. Deploy ke Subdomain `animasi.naltech.web.id` (Gratis SSL)

Karena aplikasi ini adalah Static SPA (`dist/`), kamu bisa deploy dalam 2 menit di **Vercel**, **Cloudflare Pages**, atau **Firebase Hosting** tanpa mengganggu `studio.naltech.web.id`:

### Opsi A — Vercel (Paling Cepat)
1. Push folder ini ke repo GitHub (atau jalankan `npx vercel --prod`).
2. Di Vercel Dashboard → **Settings → Domains** → tambahkan `animasi.naltech.web.id`.
3. Tambahkan 1 record DNS di panel domain `naltech.web.id`:
   - **Type**: `CNAME`
   - **Name**: `animasi`
   - **Target**: `cname.vercel-dns.com`
4. Tambahkan `vercel.json` (SPA rewrite) jika belum ada:
   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
   ```

### Opsi B — Cloudflare Pages
1. Hubungkan repo atau upload folder `dist/` ke Cloudflare Pages (`Build command: npm run build`, `Output: dist`).
2. Masuk **Custom Domains** → tambahkan `animasi.naltech.web.id` (Cloudflare otomatis buatkan CNAME + SSL).

### Opsi C — Firebase Hosting
1. `firebase init hosting` (public dir: `dist`, single-page rewrite: `Yes`).
2. `firebase deploy --only hosting`.
3. Di Firebase Console → **Hosting → Add custom domain** → `animasi.naltech.web.id` → ikuti DNS A/TXT record.

---

## 3. Generate Kode Lisensi Pro Lifetime untuk Pembeli (Lynk.id / Clicky.id)

Setiap pembeli Pro Lifetime (Rp69.000) cukup menerima 1 kode format `NALA-PRO-XXXX-CC` yang langsung aktif instan di dalam Studio.

Untuk men-generate batch kode valid (misalnya 20 kode unik untuk stok Lynk.id / Clicky.id), jalankan perintah Node ini di terminal lokal kamu:

```bash
node -e '
function cc(body) {
  let sum = 17;
  for (let i = 0; i < body.length; i++) sum = (sum * 31 + body.charCodeAt(i) * (i + 3)) % 1296;
  return sum.toString(36).toUpperCase().padStart(2, "0");
}
for (let i = 1; i <= 10; i++) {
  const seed = ("NL" + String(i).padStart(2, "0")).toUpperCase();
  console.log(`NALA-PRO-${seed}-${cc(seed)}`);
}
'
```

*(Untuk skala 500+ pembeli dengan proteksi anti-share multi-device, kode `src/lib/license.ts` sudah siap disambungkan ke Firebase Auth + Firestore collection `licenses/{code}`.)*
