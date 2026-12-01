# Balita Center

Sistem operasi operasional sekolah Montessori dan childcare di Indonesia (28 modul staf + 9 seksi portal orang tua **Balita Connect**), dibangun dengan Next.js 15 (App Router), TypeScript, Tailwind CSS, Firebase Authentication, Cloud Firestore, dan agen WhatsApp AI **Ailsa**.

---

## Prasyarat

- **Node.js** 20+ (disarankan LTS 20.x)
- **npm** 10+ (atau **bun** 1.x)
- Akun **Firebase** dengan **Authentication (Google Sign-In)** dan **Cloud Firestore** aktif (untuk Mode Operasional)
- Kunci API **Google Gemini** (`GEMINI_API_KEY`) atau provider LLM lain yang diatur di modul Pengaturan (untuk Ailsa dan pembuat draf surat resmi)

---

## Menjalankan Secara Lokal

1. **Instal dependensi:**
   ```bash
   npm install
   ```

2. **Salin contoh variabel lingkungan:**
   ```bash
   cp .env.example .env.local
   ```
   Isi nilai variabel di `.env.local` sesuai kebutuhan (lihat tabel di bawah).

3. **Jalankan server pengembangan (port 3000):**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser.

4. **Perintah pemeriksaan mutu (sama dengan pipeline CI):**
   ```bash
   npm run lint   # ESLint + validasi aturan keamanan firestore.rules
   npm run test   # Uji regresi unit (Vitest)
   npm run build  # Build produksi Next.js + pengecekan tipe TypeScript
   ```

---

## Variabel Lingkungan

Semua variabel didefinisikan di `.env.example`. **Jangan pernah** menuliskan kunci rahasia ke repositori Git atau mengekspos kunci server dengan awalan `NEXT_PUBLIC_`.

| Variabel | Status | Fungsi |
| --- | --- | --- |
| `GEMINI_API_KEY` | **Wajib** (untuk Ailsa & AI Surat) | Kunci API Google Gemini sisi server (`process.env.GEMINI_API_KEY`) untuk Ailsa dan pembuatan draf surat resmi. |
| `APP_URL` | **Wajib** (di produksi) | URL publik aplikasi (misalnya URL Cloud Run / domain sekolah) untuk tautan rujukan dan callback API. |
| `OPENWA_API_URL` | Opsional | Endpoint HTTPS gateway OpenWA / WhatsApp sekolah untuk pengiriman balasan keluar Ailsa. |
| `OPENWA_WEBHOOK_SECRET` | Opsional | Token Bearer bersama untuk memverifikasi webhook masuk di `/api/ailsa/webhook`. |
| `PAYMENT_WEBHOOK_SECRET` | Opsional | Secret HMAC-SHA256 untuk verifikasi webhook pembayaran SPP online di `/api/payments/webhook` (hanya dipakai jika saklar Pembayaran Online cabang dinyalakan). |
| `LLM_KEY_ENCRYPTION_SECRET` | Opsional | Secret sisi server untuk enkripsi AES-256-GCM kunci API LLM per sekolah di memori server. |

Konfigurasi klien Firebase (`apiKey`, `projectId`, `firestoreDatabaseId`, dan lainnya) dibaca dari `firebase-applet-config.json`.

---

## Mode Demo vs Mode Operasional

Aplikasi memisahkan secara ketat **Mode Demo** dan **Mode Operasional** agar data contoh tidak pernah tercampur dengan data sekolah sungguhan:

| Aspek | Mode Demo | Mode Operasional |
| --- | --- | --- |
| **Cara Masuk** | Memilih salah satu dari 10 peran contoh di layar masuk berlabel *"Masuk sebagai peran contoh (Mode Demo)"*. | Login menggunakan akun Google sekolah. **Peran tidak dipilih di layar masuk.** |
| **Penentuan Peran (RBAC)** | Mengikuti peran contoh yang dipilih untuk simulasi. | Dibaca dari dokumen `/userRoles/{email}` di Cloud Firestore (ditetapkan oleh `super_admin` atau `owner` melalui modul **Pengguna**). Akun tanpa peran aktif tertolak di gerbang akses dan tidak dapat membuka modul apa pun. |
| **Kondisi Data Awal** | Memuat paket data contoh terisolasi di memori (`lib/demo-seed-bundle.ts`) secara dinamis hanya saat Mode Demo diaktifkan. | Mulai dari **data kosong** (0 anak, 0 cabang, 0 tagihan). Saat ruang kerja kosong, alur **Penyiapan Awal** 6 langkah muncul otomatis untuk mengisi organisasi & cabang, program & kelas, periode ajaran, pengguna awal, dan biaya resmi. |
| **Penyimpanan** | Hanya di memori browser (reset tidak memengaruhi Firestore). | Tersimpan permanen di Cloud Firestore sesuai aturan keamanan `firestore.rules` dan mencatat Jejak Audit untuk perubahan data kritis. |
| **Fitur Tambahan per Cabang** | Saklar *Pembayaran Online* dan *Unggah Media Langsung* bawaannya tetap **MATI** (`false`). | Saklar bawaan **MATI** sesuai perilaku PRD Balita Center v2.0; hanya `owner` dan `branch_manager` yang dapat mengubahnya per cabang di menu **Pengaturan**, dan setiap perubahan tercatat di Jejak Audit. |

---

## Uji Regresi Otomatis & CI

Suite uji unit berbasis **Vitest** (`tests/*.test.ts`) menjaga logika inti aplikasi agar tidak rusak diam-diam:

- `tests/rbac.test.ts`: Memverifikasi `hasPermission` untuk seluruh **10 peran** (izin yang diperbolehkan dan yang ditolak per peran), total 105 pemetaan RBAC, isolasi portal `orang_tua`, dan izin saklar fitur cabang (`owner` dan `branch_manager`).
- `tests/daily-report-publish.test.ts`: Memverifikasi `evaluatePublishChecklist` dan `validateDailyReportPublishGate` untuk 3 syarat terbit laporan harian (fasilitator utama, aktivitas berbintang dengan apparatus, minimal 1 foto termasuk penolakan tanpa foto).
- `tests/cash-book-rules.test.ts`: Memverifikasi 6 sumber buku kas sah (`manual`, `tagihan`, `spp_massal`, `nota`, `payroll`, `konfirmasi_online`), penolakan sumber ilegal, serta otomatisasi pelunasan SPP ke buku kas (`tagihan`) dan penerbitan kwitansi.
- `tests/ailsa-contradiction.test.ts`: Memverifikasi deteksi kontradiksi Bank Pengetahuan aktif (`detectActiveKnowledgeConflicts`) untuk konflik nominal biaya, jadwal operasional, dan polaritas aturan, serta eskalasi wajib ke admin (`runAilsaServerBrain`).

Workflow GitHub Actions terletak di `.github/workflows/ci.yml` dan otomatis menjalankan `npm run lint`, `npm run test`, dan `npm run build` pada setiap `push` maupun `pull_request` ke cabang `main`.

---

## Cara Deploy

### 1. Deploy Aplikasi Next.js (Cloud Run / Hosting Node.js)

1. Pastikan seluruh variabel lingkungan wajib (`GEMINI_API_KEY`, `APP_URL`, serta secret opsional yang dipakai) sudah diatur di layanan hosting / Cloud Run.
2. Jalankan pemeriksaan penuh sebelum rilis:
   ```bash
   npm ci
   npm run lint
   npm run test
   NODE_ENV=production npm run build
   ```
3. Jalankan server produksi pada port 3000 (atau port yang ditetapkan environment):
   ```bash
   npm run start
   ```

### 2. Deploy Aturan Keamanan Firestore (`firestore.rules`)

Setiap perubahan pada `firestore.rules` wajib lolos `npm run lint` lalu di-deploy ke proyek Firebase yang tercantum di `firebase-applet-config.json`:

```bash
firebase deploy --only firestore:rules
```

Pastikan akun Super Admin awal terdaftar dengan benar di aturan keamanan dan penetapan peran staf dikelola lewat modul **Pengguna**.
