# PRD LENGKAP — BALITA CENTER

**Product Requirements Document — Sistem ERP Multi-Cabang untuk Montessori & Childcare**
Versi 2.0 — 28 November 2026
Disusun oleh: RotaLogic (Wildan) — Dokumen induk produk; menggabungkan PRD generator 54 bab (31 Okt 2026), Addendum V2 Inovasi, paket database final, dan hasil evaluasi Ailsa Fase 2.

---

## 00. Kontrol Dokumen

| Item | Isi |
|---|---|
| Nama produk | Balita Center |
| Jenis | ERP multi-cabang untuk sekolah Montessori & childcare (PAUD) |
| Situs live | https://balita.rotalogic.id |
| Repositori | https://github.com/rotalogic/balita-center |
| Stack | Next.js 14 + React 18 + TypeScript + PostgreSQL 16 |
| Database | 66 tabel, 158 foreign key, 669 kolom |
| Status dokumen | v2.0 — dokumen induk (PRD asli + addendum + realita implementasi) |
| Harga komersial | Setup satu kali Rp30.000.000 + Rp1.500.000/sekolah/bulan; prabayar tahunan Rp15.000.000 (bayar 10 bulan, pakai 12) |

**Riwayat versi ringkas:** v0.x PRD generator 54 bab (31 Okt 2026) → Addendum V2, 5 tabel inovasi (31 Okt 2026) → paket database final 66 tabel (1 Nov 2026) → aplikasi v1.1.0 (1 Nov 2026) → login Google OAuth (15 Nov 2026) → Ailsa multi-provider LLM + perbaikan brain.ts (27 Nov 2026) → evaluasi Fase 2 tuntas (27 Nov 2026).

---

## 01. Ringkasan Eksekutif

Balita Center adalah sistem operasi lengkap untuk jaringan sekolah Montessori dan childcare: satu organisasi induk membawahi banyak cabang, dan setiap cabang menjalankan seluruh operasionalnya di dalam satu sistem — penerimaan siswa (admission), data anak dan wali, pembelajaran dan kurikulum, laporan harian (daily report) dengan alur review, kesehatan anak, keuangan dan SPP, SDM, komunikasi orang tua lewat portal Balita Connect, sampai agen WhatsApp AI bernama **Ailsa** yang menjawab pertanyaan calon orang tua hanya dari Bank Pengetahuan yang disetujui sekolah.

Tiga hal yang membedakan Balita Center dari aplikasi administrasi sekolah biasa:

1. **Laporan harian adalah produk inti, bukan lampiran.** Daily report melewati alur draft → review → revisi → publish dengan syarat keras di level database: laporan tidak bisa diterbitkan sebelum fasilitator utama dipilih, ada aktivitas berbintang dengan apparatus, dan minimal satu foto terlampir.
2. **Kurikulum Montessori terstruktur di dalam sistem.** Siklus belajar bertema, bahan ajar per area Montessori, catatan anekdotal, skrining perkembangan, dan rapor terhubung dalam satu rantai observasi anak.
3. **AI yang dibatasi, bukan dibebaskan.** Ailsa hanya boleh menjawab dari dokumen yang disetujui admin, wajib menolak bila tidak tahu, dan perilakunya sudah diuji dengan set tes 190 soal yang dibekukan sebelum dijalankan: akurasi 94%, penolakan benar 99%, halusinasi 3,16%, ketepatan sitasi 100% (evaluasi terkendali, corpus fiksi — lihat Bab 12).

---

## 02. Fondasi Produk

### 2.1 Masalah yang diselesaikan

- Sekolah multi-cabang mengelola data di spreadsheet dan grup WhatsApp yang terpisah-pisah; pemilik tidak punya satu pandangan utuh.
- Laporan harian untuk orang tua dibuat manual di chat, tidak konsisten, tidak terarsip, dan tidak ada kontrol kualitas sebelum terkirim.
- Pertanyaan calon orang tua (biaya, jadwal trial, syarat daftar) dijawab berulang oleh admin, sering tidak konsisten antar cabang.
- Data anak — termasuk data kesehatan dan dokumen identitas keluarga — tersebar tanpa kontrol akses per peran dan tanpa jejak audit.

### 2.2 Visi dan positioning

Menjadi sistem operasi standar untuk jaringan Montessori/childcare di Indonesia: operasional rapi di belakang, pengalaman orang tua yang hangat di depan, dan AI yang jujur tentang batas pengetahuannya. Balita Center **bukan** website sekolah, bukan dashboard admin generik, dan bukan bagian dari produk lain (bukan CYBORG).

### 2.3 Prinsip produk

- **Human authority:** AI menyusun draf dan menjawab dari dokumen; manusia (guru, reviewer, admin) yang menyetujui dan menerbitkan.
- **Satu sumber kebenaran per cabang:** semua modul membaca database yang sama; `branch_id` wajib pada tabel operasional.
- **Kejujuran sistem:** status, batas, dan kegagalan ditampilkan apa adanya (mis. syarat publish yang belum terpenuhi ditunjukkan sebagai daftar centang, bukan error samar).
- **Data anak adalah data sensitif:** akses minimum per peran, jejak audit, dan verifikasi identitas sebelum data anak dibuka (termasuk oleh AI).

### 2.4 Identitas visual (tetap, tidak diganti)

Deep Blue `#173FAD`, Teal `#008F83`, Warm Cream `#FFF9F0`, Sage `#BCE9D7`; tipografi Plus Jakarta Sans (judul) dan Inter (isi); sidebar ±240px; radius kartu 12–20px; gaya ramah anak namun profesional untuk staf.

---

## 03. Pengguna dan Peran (RBAC)

10 peran, 23 izin (permission), 105 pemetaan peran–izin dalam database:

| Peran | Siapa | Akses inti |
|---|---|---|
| `super_admin` | Pengelola platform (RotaLogic) | Seluruh organisasi dan cabang |
| `owner` | Pemilik jaringan sekolah | Semua cabang, laporan investor, keuangan konsolidasi |
| `investor` | Investor | Dasbor dan laporan investor (baca) |
| `branch_manager` | Manajer cabang | Operasional satu cabang penuh |
| `kepala_sekolah` | Kepala sekolah | Akademik, review laporan, SDM cabang |
| `koordinator_akademik` | Koordinator kurikulum | Siklus belajar, bahan ajar, rapor, skrining |
| `guru` | Guru/fasilitator kelas | Anak kelasnya, daily report, anekdotal, absensi |
| `staf_keuangan` | Staf keuangan | Tagihan SPP, pembayaran, buku kas, payroll |
| `staf_hr` | Staf SDM | Data staf, rekrutmen, cuti, kehadiran staf |
| `orang_tua` | Wali murid | Balita Connect: data anaknya sendiri saja |

---

## 04. Arsitektur Informasi — Peta Modul

Aplikasi staf memiliki 28 modul; portal orang tua (Balita Connect) memiliki 9 seksi.

**Modul staf:** Dasbor · Anak · Admission · Daily Reports · Akademik · Bahan Ajar · Anekdotal · Minat & Bakat · Skrining · Rapor · Event · Kalender · Absensi · Kesehatan (di dalam data anak & skrining) · Keuangan · SDM · Komunikasi · Surat · Peraturan · Masukan · Refleksi · Papan Poin · Portal Guru · Laporan · Investor · Cabang · Pengguna · Audit (Jejak Audit) · Pengaturan · Ailsa.

**Balita Connect (orang tua):** Beranda anak · Laporan Harian · Perkembangan & Rapor · Kesehatan · Tagihan & Pembayaran · Pesan ke Sekolah · Event & RSVP · Pengumuman · Dokumen Anak.

---

## 05. Kebutuhan Fungsional per Modul

### 5.1 Dasbor
Ringkasan cabang secara real-time: jumlah anak aktif, kehadiran hari ini, laporan yang menunggu review, tagihan belum lunas, lead admission baru, dan sapaan sesuai waktu. Owner melihat konsolidasi semua cabang.

### 5.2 Anak (data induk)
Wizard tambah anak 4 langkah (identitas anak → data wali → kesehatan & kebutuhan khusus → dokumen). Profil anak 4 tab: data diri, wali (termasuk NIK, pekerjaan, alamat), kesehatan (golongan darah, alergi, imunisasi, pemeriksaan medis), dan dokumen (akta, KK, foto). Setiap anak terikat ke satu cabang dan satu kelas/program.

### 5.3 Admission (penerimaan)
Pipeline lead dari masuk sampai terdaftar: sumber lead, jadwal trial, tindak lanjut terjadwal (`lead_followups`), status per tahap, dan konversi menjadi data anak. Lead dari percakapan Ailsa masuk ke pipeline yang sama.

### 5.4 Daily Reports (modul inti)
Editor dua kolom dengan 7 langkah bernomor: (1) pilih anak & tanggal, (2) fasilitator utama, (3) aktivitas hari ini (dengan jam, apparatus, dan penanda bintang untuk aktivitas utama), (4) foto/video dokumentasi, (5) kondisi anak (mood + catatan, kualitas tidur siang, level makan & camilan, toilet), (6) saran kegiatan di rumah, (7) pratinjau & kirim review.

Alur status: `draft → menunggu_review → revisi / disetujui → published`. **Syarat publish ditegakkan trigger database** (`trg_daily_report_publish`): fasilitator utama wajib dipilih, minimal satu aktivitas berbintang dengan apparatus, minimal satu foto. Pelanggaran ditolak server dengan pesan yang jelas (HTTP 422) dan ditampilkan sebagai daftar centang syarat di layar review.

Mode Review & Approval: reviewer (kepala sekolah/koordinator) menyetujui, meminta revisi dengan catatan, atau menerbitkan. Setelah publish, orang tua melihat laporan di Balita Connect dan saran kegiatan rumah (`home_activity_suggestions`) dibuat dari katalog (`home_activity_catalog`).

### 5.5 Akademik dan Kurikulum
Lihat Bab 06 (Kurikulum) — modul Akademik mengelola siklus belajar, Bahan Ajar mengelola katalog materi per area, Anekdotal mencatat observasi, Skrining mengelola instrumen perkembangan, Rapor menghasilkan laporan berkala.

### 5.6 Kesehatan
Pemeriksaan kesehatan berkala, imunisasi, pemeriksaan medis, alergi, dan kebutuhan khusus anak — tercatat per anak dengan tanggal dan petugas; alergi ditampilkan menonjol di profil dan laporan harian.

### 5.7 Event dan Kalender
Acara sekolah per cabang dengan RSVP orang tua dari Balita Connect; kalender menggabungkan acara, trial admission, dan tenggat tindak lanjut.

### 5.8 Keuangan
- **SPP massal:** pembuatan tagihan untuk satu kelas/program dalam satu aksi.
- **Pembayaran:** status `menunggu / terkonfirmasi / gagal`; konfirmasi pembayaran otomatis menulis buku kas dengan `source_type = 'tagihan'`.
- **Buku kas:** sumber hanya dari nilai yang sah (`manual, tagihan, spp_massal, nota, payroll, konfirmasi_online`) — ditegakkan CHECK constraint.
- **Kwitansi SPP** diterbitkan saat tagihan berstatus lunas.
- Laporan keuangan per cabang dan konsolidasi owner.

### 5.9 SDM
Data staf per cabang, kehadiran staf (`work_date`), pengajuan cuti dengan persetujuan/penolakan atasan, rekrutmen bertahap (tahap akhir `keputusan`), dan payroll yang terhubung ke buku kas.

### 5.10 Komunikasi dan Surat
Pesan orang tua ↔ sekolah (dua arah, per anak), pengumuman per cabang/kelas, dan surat resmi sekolah dari templat. Masukan orang tua tercatat di modul Masukan untuk ditindaklanjuti.

### 5.11 Laporan, Investor, Audit
Laporan operasional per modul; dasbor investor (baca-saja) berisi pertumbuhan siswa dan pendapatan per cabang; **Jejak Audit** mencatat siapa mengubah apa dan kapan — termasuk akses ke data anak.

### 5.12 Pengaturan, Cabang, Pengguna
Organisasi induk, cabang, tahun ajaran/program, pengguna dan perannya, serta pengaturan Ailsa (Bab 12).

---

## 06. Kurikulum

Bab ini menetapkan **sistem kurikulum** di dalam Balita Center: struktur program, area belajar Montessori, siklus tema, rantai observasi–penilaian–rapor, dan isi acuan awal kurikulum. Isi acuan bersifat baseline yang divalidasi dan disesuaikan oleh koordinator akademik masing-masing sekolah; sistem menyediakan struktur, katalog, dan alur kerjanya.

### 6.1 Landasan

- **Metode Montessori:** lingkungan yang disiapkan (prepared environment), kebebasan terarah dalam batas, apparatus yang mengoreksi diri (control of error), periode sensitif, dan guru sebagai pengamat–fasilitator, bukan penceramah.
- **Kesesuaian PAUD Indonesia:** enam aspek perkembangan anak usia dini — (1) nilai agama dan moral, (2) fisik-motorik, (3) kognitif, (4) bahasa, (5) sosial-emosional, (6) seni — menjadi kerangka capaian yang dipetakan dari aktivitas Montessori.
- **Prinsip pencatatan:** setiap aktivitas yang dilaporkan ke orang tua harus dapat ditelusur ke siklus belajar, bahan ajar/apparatus, dan aspek perkembangan yang dilatih.

### 6.2 Program per rentang usia

| Program | Usia acuan | Fokus utama |
|---|---|---|
| Toddler | ±1–2,5 tahun | Kemandirian dasar, gerak, bahasa pertama, rutinitas dan rasa aman |
| Playgroup | ±2,5–4 tahun | Practical life, sensorial, bahasa lisan, sosialisasi, motorik halus |
| TK A | ±4–5 tahun | Pra-literasi dan pra-numerasi terstruktur, sensorial lanjut, budaya |
| TK B | ±5–6 tahun | Kesiapan sekolah dasar: literasi, numerasi, kemandirian belajar |

Rentang usia adalah acuan penempatan awal; keputusan akhir penempatan anak mengikuti observasi sekolah dan tercatat di profil anak.

### 6.3 Lima area kurikulum Montessori

**A. Practical Life (kehidupan praktis)** — tujuan: kemandirian, konsentrasi, koordinasi, keteraturan.
Contoh apparatus/aktivitas per jenjang: menuang air dan memindahkan benda (Toddler) → mengancing, mengikat, menyapu, menyiapkan camilan (Playgroup) → merawat lingkungan, menjahit sederhana, tata krama dan kesopanan/grace and courtesy (TK).

**B. Sensorial** — tujuan: mempertajam indra dan fondasi berpikir klasifikasi.
Contoh: menara merah muda (pink tower), tangga cokelat, silinder berknop, kain peraba, kotak bunyi, klasifikasi warna dan bentuk geometri; jenjang TK menambahkan konstruksi binomial/trinomial secara sensoris.

**C. Bahasa** — tujuan: dari bahasa lisan menuju membaca dan menulis.
Urutan acuan: permainan bunyi dan kosakata (Toddler/Playgroup) → huruf amplas (sandpaper letters) dan bunyi fonetik → kotak objek dan kata pertama → membaca kata dan kalimat sederhana, menulis dengan movable alphabet (TK A/B).

**D. Matematika** — tujuan: konsep jumlah dari konkret ke abstrak.
Urutan acuan: konsep banyak–sedikit dan berhitung lisan (Playgroup) → batang bilangan (number rods), kartu angka, spindle box → manik emas dan operasi konkret (penjumlahan/pengurangan dengan material), menuju simbol abstrak (TK B).

**E. Budaya dan Alam (Cultural)** — tujuan: mengenal dunia — geografi sederhana (peta teka-teki, globe), alam dan makhluk hidup (siklus hidup, merawat tanaman/hewan), sains sederhana (tenggelam–terapung, magnet), seni, musik, dan gerak. Terhubung dengan tema siklus belajar.

Setiap bahan ajar di katalog (modul Bahan Ajar) wajib memiliki: nama, area, jenjang program, tujuan/aspek perkembangan yang dipetakan, apparatus yang dipakai, dan langkah presentasi singkat — karena nama apparatus inilah yang muncul di daily report orang tua.

### 6.4 Siklus belajar dan tema

Pembelajaran berjalan dalam **siklus belajar** (`learning_cycles`) yang memiliki tema — contoh tema per periode: Diriku, Keluargaku, Lingkunganku, Binatang, Tanaman, Kendaraan, Alam Semesta, Profesiku. Koordinator akademik menyusun siklus per cabang dan periode; guru memilih aktivitas dari bahan ajar yang terpetakan ke siklus aktif. Sistem menolak kekacauan versi: aktivitas laporan harian mengambil bahan ajar dari katalog aktif, bukan teks bebas tanpa acuan.

### 6.5 Alur hari anak (acuan)

Kedatangan & penyambutan → lingkaran pagi (doa, kalender, tema hari ini) → **masa kerja Montessori** (anak memilih pekerjaan dari area, guru mempresentasikan dan mengobservasi) → camilan & practical life → bermain luar/motorik kasar → makan siang → istirahat/tidur siang (Toddler–Playgroup) atau kegiatan tenang → lingkaran penutup & refleksi → penjemputan. Jam kegiatan dicatat guru di daily report (kolom waktu aktivitas) — laporan menampilkan hanya jam yang benar-benar diisi guru.

### 6.6 Observasi, anekdotal, dan skrining

- **Catatan anekdotal:** observasi singkat terstruktur per anak (tanggal, konteks aktivitas, perilaku yang teramati, interpretasi guru) — bahan baku penilaian perkembangan, bukan sekadar arsip.
- **Minat & bakat:** catatan kecenderungan anak yang teramati dari pilihan pekerjaannya dari waktu ke waktu.
- **Skrining perkembangan:** instrumen berkala per rentang usia untuk enam aspek perkembangan; hasil skrining bersifat internal sekolah dan menjadi dasar komunikasi dengan orang tua bila ditemukan hal yang perlu perhatian — sistem tidak memberi diagnosis medis.

### 6.7 Penilaian dan rapor

Rapor berkala disusun dari rantai data yang sudah ada: aktivitas daily report (apparatus dan area), catatan anekdotal, hasil skrining, dan capaian milestone per anak (`student_milestones`, `child_development_records`). Narasi rapor per aspek perkembangan disusun guru dari bukti observasi — tidak dihasilkan otomatis tanpa tinjauan guru. Rapor diterbitkan ke Balita Connect setelah disetujui kepala sekolah.

### 6.8 Kegiatan di rumah

Setiap laporan terbit dapat disertai satu saran kegiatan rumah dari katalog, dipilih berdasarkan aktivitas berbintang hari itu dan jenjang anak — menjembatani pekerjaan di sekolah dengan penguatan di rumah, tanpa membebani orang tua dengan tugas formal.

### 6.9 Peran kurikulum dalam sistem

Koordinator akademik memiliki siklus, katalog bahan ajar, instrumen skrining, dan persetujuan rapor; guru mengeksekusi dan mengobservasi; kepala sekolah menyetujui penerbitan. Perubahan katalog bahan ajar berlaku ke depan dan tidak mengubah laporan yang sudah terbit (laporan menyimpan nama aktivitas dan apparatus saat diterbitkan).

---

## 07. Balita Connect — Portal Orang Tua

Sembilan seksi: Beranda (ringkasan anak hari ini), Laporan Harian (terbit setelah publish), Perkembangan & Rapor, Kesehatan, Tagihan & Pembayaran (termasuk kwitansi saat lunas), Pesan ke Sekolah, Event & RSVP, Pengumuman, Dokumen Anak. Orang tua hanya melihat anaknya sendiri; identitas wali terhubung ke data anak lewat akun wali. Portal adalah kanal resmi komunikasi — mengurangi ketergantungan pada grup WhatsApp kelas.

## 08. Ailsa — Agen WhatsApp AI

### 8.1 Tugas dan batas keras
Ailsa menjawab calon orang tua dan wali di WhatsApp/simulator: biaya, program, jadwal trial, syarat pendaftaran, dan informasi sekolah lain **hanya** dari Bank Pengetahuan (`bot_knowledge_entries`) yang berstatus aktif — entri hanya aktif setelah disetujui admin. Ailsa wajib menolak/mengeskalasi ke admin bila: informasi tidak ada di bank, pertanyaan meminta data anak tanpa verifikasi identitas, dokumen yang ditemukan saling bertentangan, atau pengguna meminta pengecualian aturan sekolah.

### 8.2 Arsitektur perilaku
Prompt sistem tunggal berisi skema keluaran terstruktur (maksud, keyakinan, pengetahuan yang dipakai, perlu-admin, eskalasi); lapisan pengawal (guard) menahan jawaban yang tidak memenuhi syarat (mis. keyakinan rendah, permintaan data anak tanpa verifikasi) dan menggantinya dengan penolakan aman + serahan ke admin. Panel Proses menampilkan model, maksud, keyakinan, judul pengetahuan yang dipakai, dan alasan penahanan — transparansi untuk admin. Draf AI untuk laporan harian (`ai_report_drafts`) bersifat usulan dari dikte guru dan **tidak pernah terbit otomatis**.

### 8.3 Multi-provider LLM
Kartu Kunci LLM mendukung DeepSeek, Google Gemini, Anthropic Claude, OpenAI, dan endpoint kustom (OpenAI-compatible), dipilih dari pemilih provider; kunci disimpan sekolah sendiri di pengaturannya. Catatan kompatibilitas yang sudah terbukti di lapangan: endpoint Gemini hanya menghormati satu pesan system — prompt dan konteks wajib digabung (perbaikan `brain.ts`, commit `3a7feae`).

### 8.4 Bukti evaluasi (Fase 2, 27 Nov 2026)
Metode: set tes 190 soal dibekukan sebelum run (manifest SHA-256), corpus fiksi terkendali "Sekolah Melati Ceria" (42 entri pengetahuan), jawaban pertama dinilai tanpa ulangan, model Gemini 3.5 Flash-Lite tercatat pada 200/200 panggilan. Hasil: **akurasi terjawab 47/50 (94%) · penolakan benar 99/100 · halusinasi 6/190 (3,16%) · sitasi benar 47/47 (100%)**. Kegagalan yang dipublikasikan: memilih pemenang saat dokumen konflik (3 soal S-KON), satu klaim keliru soal data NIK/KK, dua soal terjawab yang dijawab "tidak tahu", satu UUID sitasi bocor ke teks pengguna. **Batas klaim: ini evaluasi terkendali, bukan performa produksi.** Status produksi: gateway WhatsApp (OpenWA) belum terpasang; aktivasi adalah keputusan pemilik.

## 09. Arsitektur Data

66 tabel dalam domain: organisasi & cabang (`organizations`, `branches`), pengguna & RBAC (`users`, `roles`, `permissions`, `role_permissions`, `user_roles`), anak & wali (`children`, `guardians`), akademik (`learning_cycles`, bahan ajar, `student_milestones`, `child_development_records`), laporan harian (`daily_reports`, aktivitas, foto/media, `daily_report_reviews`), kesehatan (`health_checks`, `immunizations`, `medical_examinations`, `child_allergies`), keuangan (`invoices`, `payments`, `cash_book_entries`), SDM & rekrutmen, admission (`leads`, `lead_followups`), komunikasi (`parent_messages`, `announcements`, `school_events`, `event_rsvps`), dokumen anak, dan AI (`bot_settings`, `bot_knowledge_entries`, `bot_conversations`, `ai_report_drafts`, `home_activity_catalog`, `home_activity_suggestions`). Integritas ditegakkan di database: foreign key, CHECK constraint (mis. sumber buku kas), dan trigger syarat publish. Paket instalasi satu berkas SQL tersedia dan teruji di PostgreSQL 16 (66 tabel / 158 FK / seed RBAC 10 peran–23 izin–105 pemetaan).

## 10. Arsitektur Sistem dan Teknologi

Next.js 14 (App Router) + React 18 + TypeScript, akses data `pg` langsung ke PostgreSQL 16, keluaran `standalone` untuk VPS/Docker (`docker compose`: db + app port 3000). Login staf mendukung kata sandi dan **Masuk dengan Google (OAuth 2.0)**. Token desain CSS variables mengikuti identitas visual Bab 2.4. Kode sumber terpusat di repositori GitHub dengan pemeriksaan build otomatis (GitHub Actions) pada setiap push.

## 11. Keamanan dan Privasi Data Anak

- Kontrol akses per peran dan per cabang; orang tua terisolasi ke anaknya sendiri.
- Jejak audit untuk perubahan data dan akses data anak.
- Data identitas keluarga (NIK/KK) diperlakukan sebagai data sensitif: tidak pernah dikonfirmasi maupun disangkal keberadaannya oleh AI kepada pihak tak terverifikasi.
- Belum termasuk dan dinyatakan terbuka: kebijakan Row-Level Security per cabang/anak di level database dan akun super-admin awal bawaan (disengaja tidak disertakan demi keamanan kredensial bawaan).
- Kunci API LLM milik sekolah disimpan di pengaturan sekolah dan tidak pernah ditampilkan penuh (hanya masker).

## 12. Kebutuhan Non-Fungsional

Kinerja: halaman operasional < 2 detik pada koneksi sekolah umum; jawaban Ailsa ±1–2 detik pada model ringan. Ketersediaan: layanan aplikasi dan database berjalan sebagai layanan yang pulih otomatis setelah restart server. Pencadangan: sebelum setiap perubahan produksi wajib ada cadangan penuh (kode + data) yang terverifikasi. Bahasa antarmuka: Bahasa Indonesia. Perangkat: desktop staf dan mobile orang tua.

## 13. Model Bisnis

Harga: setup satu kali **Rp30.000.000** + **Rp1.500.000/sekolah/bulan**, atau prabayar tahunan **Rp15.000.000** (bayar 10, pakai 12). Ketentuan premium/multi-cabang lanjutan dan diskon pilot belum diputuskan pemilik. Biaya platform pihak ketiga (LLM, WhatsApp gateway, hosting) berada di akun/biaya klien sesuai kesepakatan implementasi.

## 14. Status Implementasi (jujur, per 28 Nov 2026)

**Sudah terbangun dan teruji:** database 66 tabel + trigger publish; aplikasi 28 modul staf dan Balita Connect 9 seksi; alur daily report draft→review→publish; SPP massal dan konfirmasi pembayaran ke buku kas; cuti SDM; login Google; Ailsa (simulator + bank pengetahuan + multi-provider) dengan evaluasi Fase 2 tuntas; situs live di balita.rotalogic.id; pemeriksaan build otomatis GitHub Actions hijau.

**Belum / batas yang dinyatakan:** versi live masih berjalan rilis lama dibanding kode terbaru (deploy menunggu aba-aba pemilik, di jam sepi, dengan cadangan produksi); gateway WhatsApp produksi (OpenWA) belum terpasang; pembayaran online (payment gateway) belum terintegrasi — konfirmasi pembayaran masih dicatat staf; unggah foto masih lewat URL (belum penyimpanan objek S3/R2); RLS database belum diterapkan; sebagian halaman modul adalah daftar data nyata tanpa formulir CRUD sendiri.

## 15. Roadmap

1. **Stabilisasi produksi:** samakan versi live dengan kode terbaru; uji ulang 8 titik yang pernah dicatat (kwitansi, buku kas, lead, sitasi Ailsa, Jilid kurikulum).
2. **Ailsa produksi:** pemasangan gateway WhatsApp atas keputusan pemilik, dengan hasil evaluasi Fase 2 sebagai syarat mutu awal.
3. **Pembayaran:** integrasi payment gateway dan rekonsiliasi otomatis.
4. **Media:** unggah foto/video ke penyimpanan objek.
5. **Penguatan data:** RLS per cabang, cadangan otomatis terjadwal.
6. **Kurikulum lanjutan:** bank instrumen skrining per rentang usia dan templat rapor per jenjang yang disahkan koordinator akademik.

## 16. Risiko, Asumsi, Ketergantungan

Risiko utama: kebocoran data anak (dimitigasi RBAC + audit + verifikasi AI), jawaban AI di luar dokumen (dimitigasi bank pengetahuan + pengawal + evaluasi berkala), batas kuota API LLM (terbukti saat evaluasi: 68 penolakan 429 pada run tanpa jeda — produksi memerlukan jeda/kuota berbayar), dan perubahan versi diam-diam antara kode dan live. Asumsi: sekolah menyediakan admin Bank Pengetahuan dan reviewer laporan; koordinator akademik mengesahkan isi kurikulum baseline Bab 06 sebelum dipakai sebagai acuan resmi cabang.

## 17. Kriteria Penerimaan dan KPI

Penerimaan per rilis: build lolos, alur inti (anak → laporan terbit → orang tua melihat; lead → trial → terdaftar; tagihan → lunas → kwitansi) lolos uji ujung-ke-ujung, dan tidak ada regresi pada syarat publish. KPI produk: % laporan terbit tepat waktu, waktu review rata-rata, % tagihan lunas per bulan, jumlah lead yang berkonversi, dan untuk Ailsa: akurasi, tingkat penolakan benar, dan tingkat halusinasi pada set tes berkala — dengan ambang Fase 2 (94% / 99% / ≤3,16%) sebagai garis dasar yang tidak boleh turun tanpa penjelasan.

---

### Lampiran A — Daftar tabel per domain
Tersedia lengkap di paket database: `05_kamus_data.csv` (669 kolom) dan `04_erd.md` (149 relasi unik) di folder database proyek.

### Lampiran B — Dokumen sumber
PRD generator 54 bab (`PRD-Balita-Center-COMPLETE-DOCS.zip`), `ADDENDUM-PRD-V2-INOVASI.md`, catatan penggabungan database (`06_catatan.md`), laporan evaluasi (`fase-2-laporan-hasil.md`), dan kartu versi evaluasi (`fase-0-kartu-versi-agent-wa-sekolah.md`).

*— Akhir dokumen. PRD v2.0 ini adalah dokumen induk; perubahan berikutnya dicatat sebagai addendum bernomor, bukan menimpa sejarah.*
