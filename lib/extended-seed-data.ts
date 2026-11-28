import type {
  AuditLogEntry,
  ClassPointAward,
  ParentFeedback,
  SchoolLetter,
  SchoolRuleDoc,
  StudentReportCard,
  TalentObservation,
  TeacherReflection,
} from '@/lib/types';

export const INITIAL_TALENT_OBSERVATIONS: TalentObservation[] = [
  {
    id: 'tal-1',
    branchId: 'cabang-malang',
    childId: 'anak-1',
    date: '2026-11-26',
    dominantArea: 'Sensorial',
    interestCategory: 'Konstruksi & Logika',
    chosenApparatus: 'Menara Merah Muda & Tangga Cokelat',
    evidence:
      'Alya berulang kali menggabungkan kubus Menara Merah Muda dengan prisma Tangga Cokelat untuk membuat pola jembatan simetris secara mandiri selama 35 menit.',
    supportSuggestion:
      'Perkenalkan ekstensi kartu pola Pink Tower + Brown Stair serta blok bangunan geometri kayu di sudut seni.',
    observerName: 'Ibu Sari Wulandari',
  },
  {
    id: 'tal-2',
    branchId: 'cabang-malang',
    childId: 'anak-2',
    date: '2026-11-25',
    dominantArea: 'Bahasa',
    interestCategory: 'Bahasa & Cerita',
    chosenApparatus: 'Huruf Amplas & Kartu Cerita Seri Hewan',
    evidence:
      'Bima senang menyusun cerita lisan sepanjang 6 kalimat dari tiga kartu gambar dan aktif bertanya kosakata baru saat lingkaran pagi.',
    supportSuggestion:
      'Ajak Bima memulai kotak objek fonetik dua suku kata dan panggung cerita boneka jari bersama teman sebaya.',
    observerName: 'Ibu Dita Prameswari',
  },
  {
    id: 'tal-3',
    branchId: 'cabang-malang',
    childId: 'anak-4',
    date: '2026-11-24',
    dominantArea: 'Matematika',
    interestCategory: 'Konstruksi & Logika',
    chosenApparatus: 'Manik Emas (Golden Beads)',
    evidence:
      'Rafa antusias menukar satuan ke puluhan dan menghitung jumlah peralatan makan seluruh teman sebelum makan siang.',
    supportSuggestion:
      'Lanjutkan ke papan penjumlahan konkret (Addition Strip Board) dan permainan bank nilai tempat.',
    observerName: 'Ibu Dita Prameswari',
  },
  {
    id: 'tal-4',
    branchId: 'cabang-batu',
    childId: 'anak-10',
    date: '2026-11-23',
    dominantArea: 'Budaya dan Alam',
    interestCategory: 'Alam & Kepedulian',
    chosenApparatus: 'Kebun Herbal & Kartu Siklus Hidup',
    evidence:
      'Jaka paling cepat menyadari tanah tanaman yang kering dan mengajak teman memeriksa daun tomat setiap pagi.',
    supportSuggestion:
      'Berikan peran rutin Koordinator Kebun Kelas dan jurnal gambar pertumbuhan tanaman mingguan.',
    observerName: 'Ibu Laila Fitria, S.Psi',
  },
  {
    id: 'tal-5',
    branchId: 'cabang-surabaya',
    childId: 'anak-11',
    date: '2026-11-22',
    dominantArea: 'Practical Life',
    interestCategory: 'Musik & Gerak',
    chosenApparatus: 'Baki Ritme & Gerak Keseimbangan Garis',
    evidence:
      'Kalea berjalan di garis elips sambil membawa lonceng tanpa membunyikannya dan sangat responsif pada ketukan perkusi kayu.',
    supportSuggestion:
      'Tambahkan aktivitas lonceng Montessori dan gerak berirama pada sesi motorik pagi.',
    observerName: 'Ibu Laila Fitria, S.Psi',
  },
];

export const INITIAL_REPORT_CARDS: StudentReportCard[] = [
  {
    id: 'rapor-1',
    branchId: 'cabang-malang',
    childId: 'anak-1',
    period: 'Semester Ganjil 2026/2027',
    status: 'terbit',
    teacherName: 'Ibu Sari Wulandari',
    summaryHighlight:
      'Alya menunjukkan kemandirian yang matang dalam masa kerja Montessori, fokus tinggi di area Sensorial, dan empati hangat kepada teman baru.',
    milestonesAchieved: [
      'Menyusun Menara Merah Muda 10 kubus dengan koreksi diri mandiri',
      'Menuang air ke dua gelas dan mengelap tumpahan tanpa diminta',
      'Menyapa guru dan teman dengan kontak mata ramah setiap pagi',
    ],
    aspectNarratives: [
      {
        aspect: 'Nilai Agama & Moral',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Terbiasa memimpin doa singkat sebelum makan dan mengucapkan terima kasih kepada petugas dapur.',
      },
      {
        aspect: 'Fisik-Motorik',
        level: 'Berkembang Sangat Baik',
        narrative: 'Kontrol pergelangan tangan stabil saat menuang air dan memegang knop silinder dengan tiga jari.',
      },
      {
        aspect: 'Kognitif',
        level: 'Berkembang Sangat Baik',
        narrative: 'Mampu membandingkan gradasi ukuran tiga dimensi dan memperbaiki urutan kubus sendiri.',
      },
      {
        aspect: 'Bahasa',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Menceritakan kembali pengalaman akhir pekan dalam kalimat runtut 4-5 kata.',
      },
      {
        aspect: 'Sosial-Emosional',
        level: 'Berkembang Sangat Baik',
        narrative: 'Peka menawarkan bantuan menggulung karpet kerja kepada teman baru di kelas Playgroup.',
      },
      {
        aspect: 'Seni',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Menikmati eksplorasi warna cat air dan bernyanyi ritmis di lingkaran pagi.',
      },
    ],
    principalNote: 'Narasi objektif dan terhubung kuat dengan catatan anekdotal serta laporan harian.',
    approvedBy: 'Ibu Rini Rahmawati, S.Pd',
    publishedAt: '2026-11-26',
  },
  {
    id: 'rapor-2',
    branchId: 'cabang-malang',
    childId: 'anak-2',
    period: 'Semester Ganjil 2026/2027',
    status: 'menunggu_persetujuan',
    teacherName: 'Ibu Dita Prameswari',
    summaryHighlight:
      'Bima memasuki periode sensitif bahasa dengan antusiasme tinggi pada Huruf Amplas dan konsep kuantitas Batang Bilangan.',
    milestonesAchieved: [
      'Mengenal bunyi fonetik huruf s, m, a, b, dan k lewat Huruf Amplas',
      'Mengurutkan Batang Bilangan 1 sampai 6 secara mandiri',
      'Bekerja fokus 45 menit pada matras Montessori',
    ],
    aspectNarratives: [
      {
        aspect: 'Nilai Agama & Moral',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Menunjukkan sikap jujur saat mengembalikan apparatus ke rak semula.',
      },
      {
        aspect: 'Fisik-Motorik',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Gerakan jari telunjuk dan tengah saat meraba huruf amplas semakin terarah.',
      },
      {
        aspect: 'Kognitif',
        level: 'Berkembang Sangat Baik',
        narrative: 'Memahami korespondensi satu-satu pada batang bilangan merah-biru.',
      },
      {
        aspect: 'Bahasa',
        level: 'Berkembang Sangat Baik',
        narrative: 'Aktif mengaitkan bunyi huruf dengan benda nyata di sekitar ruang kelas.',
      },
      {
        aspect: 'Sosial-Emosional',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Sabar menunggu giliran berbicara saat lingkaran pagi berlangsung.',
      },
      {
        aspect: 'Seni',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Suka menggambar kendaraan dan menceritakan detail bagiannya.',
      },
    ],
  },
  {
    id: 'rapor-3',
    branchId: 'cabang-batu',
    childId: 'anak-9',
    period: 'Semester Ganjil 2026/2027',
    status: 'draft',
    teacherName: 'Ibu Laila Fitria, S.Psi',
    summaryHighlight:
      'Inara bertumbuh pesat dalam keberanian berbicara di kelompok kecil dan kerapian menyimpan perlengkapan pribadi.',
    milestonesAchieved: [
      'Menyimpan tas dan sandal di loker sendiri saat kedatangan',
      'Mengelompokkan warna dasar pada kotak warna Montessori',
    ],
    aspectNarratives: [
      {
        aspect: 'Nilai Agama & Moral',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Terbiasa memberi salam kepada guru saat tiba di gerbang sekolah.',
      },
      {
        aspect: 'Fisik-Motorik',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Koordinasi sendok dan menjepit pompom semakin mantap.',
      },
      {
        aspect: 'Kognitif',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Mengelompokkan benda berdasarkan warna dan tekstur dengan tepat.',
      },
      {
        aspect: 'Bahasa',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Mulai berani menjawab pertanyaan sederhana dalam lingkaran pagi.',
      },
      {
        aspect: 'Sosial-Emosional',
        level: 'Berkembang Sesuai Harapan',
        narrative: 'Nyaman berbagi alat berkebun dengan teman kelas.',
      },
      {
        aspect: 'Seni',
        level: 'Berkembang Sangat Baik',
        narrative: 'Teliti merangkai kolase daun kering dari taman sekolah.',
      },
    ],
  },
];

export const INITIAL_LETTERS: SchoolLetter[] = [
  {
    id: 'srt-1',
    branchId: 'cabang-malang',
    letterNumber: '042/BC-MLG/XI/2026',
    templateType: 'Undangan Konsultasi Rapor',
    childId: 'anak-1',
    recipientName: 'Ibu Ratna Dewi Kusuma (Wali Alya Putri Maharani)',
    date: '2026-11-26',
    subject: 'Undangan Sesi Konsultasi Rapor Semester Ganjil 2026/2027',
    body: 'Dengan hormat, kami mengundang Ayah/Bunda wali dari Alya Putri Maharani (Kelas Playgroup) untuk menghadiri sesi konsultasi perkembangan dan pembagian rapor Semester Ganjil 2026/2027 pada Jumat, 18 Desember 2026 pukul 09.00 WIB di Ruang Konsultasi Cabang Malang.',
    signedBy: 'Ibu Rini Rahmawati, S.Pd',
    status: 'Terbit',
  },
  {
    id: 'srt-2',
    branchId: 'cabang-malang',
    letterNumber: '043/BC-MLG/XI/2026',
    templateType: 'Konfirmasi Protokol Alergi',
    childId: 'anak-6',
    recipientName: 'Bapak Budi Nugroho (Wali Farel Aditya Nugroho)',
    date: '2026-11-24',
    subject: 'Konfirmasi Protokol Bebas Makanan Laut di Kelas TK A',
    body: 'Bersama surat ini kami mengonfirmasi bahwa catatan alergi berat makanan laut (udang dan kerang) milik ananda Farel Aditya Nugroho telah dipasang di papan dapur cabang, diinformasikan kepada seluruh fasilitator kelas TK A, dan menjadi syarat menu pada setiap kegiatan acara sekolah.',
    signedBy: 'Ibu Rini Rahmawati, S.Pd',
    status: 'Terbit',
  },
  {
    id: 'srt-3',
    branchId: 'cabang-batu',
    letterNumber: '019/BC-BTU/XI/2026',
    templateType: 'Pemberitahuan Kegiatan Cabang',
    recipientName: 'Seluruh Wali Murid Balita Center Cabang Batu',
    date: '2026-11-25',
    subject: 'Pemberitahuan Kegiatan Berkebun & Pakaian Nyaman Hari Kamis',
    body: 'Sehubungan dengan tema siklus belajar Lingkunganku & Alam Sekitar, kegiatan hari Kamis akan dilaksanakan di kebun herbal sekolah. Mohon menyiapkan baju ganti dan sandal anti-slip pada tas anak.',
    signedBy: 'Ibu Laila Fitria, S.Psi',
    status: 'Draft',
  },
];

export const INITIAL_SCHOOL_RULES: SchoolRuleDoc[] = [
  {
    id: 'rule-1',
    branchId: 'cabang-malang',
    code: 'PER-01',
    title: 'Tata Tertib Kedatangan, Keterlambatan & Penjemputan Anak',
    category: 'Penjemputan',
    effectiveDate: '2026-07-01',
    summary:
      'Penyambutan anak pukul 07.30-08.00 WIB. Penjemput selain wali terdaftar wajib konfirmasi tertulis lewat Balita Connect beserta identitas KTP.',
    content:
      'Demi keselamatan anak, penjemputan hanya diserahkan kepada wali yang terdaftar pada profil anak. Jika diwakilkan oleh anggota keluarga lain, orang tua wajib mengirim konfirmasi tertulis melalui pesan Balita Connect minimal 1 jam sebelum jadwal pulang dan penjemput menunjukkan kartu identitas saat serah terima di gerbang.',
    referencedByAilsa: true,
    linkedKnowledgeId: 'kb-5',
  },
  {
    id: 'rule-2',
    branchId: 'cabang-malang',
    code: 'PER-02',
    title: 'Kebijakan Pembayaran SPP Bulanan & Konfirmasi Kwitansi',
    category: 'Pembayaran SPP',
    effectiveDate: '2026-07-01',
    summary:
      'Jatuh tempo SPP tanggal 10 setiap bulan. Kwitansi digital terbit otomatis di Balita Connect setelah pembayaran berstatus Lunas.',
    content:
      'Tagihan SPP diterbitkan setiap tanggal 1 dan jatuh tempo pada tanggal 10 bulan berjalan. Pembayaran dapat dilakukan melalui kanal pembayaran online di Balita Connect atau transfer bank resmi yayasan. Pengajuan penyesuaian jadwal pembayaran dilakukan langsung dengan Staf Keuangan cabang.',
    referencedByAilsa: true,
    linkedKnowledgeId: 'kb-1',
  },
  {
    id: 'rule-3',
    branchId: 'cabang-malang',
    code: 'PER-03',
    title: 'Protokol Kesehatan, Demam & Manajemen Alergi Makanan',
    category: 'Kesehatan & Alergi',
    effectiveDate: '2026-07-01',
    summary:
      'Anak dengan suhu >= 37,8 C beristirahat di rumah minimal 24 jam bebas demam. Dapur sekolah menerapkan pemisahan wadah untuk anak dengan catatan alergi.',
    content:
      'Untuk menjaga kesehatan seluruh kelas, anak yang mengalami demam >= 37,8 C, diare, atau gejala infeksi menular dianjurkan beristirahat di rumah hingga 24 jam bebas gejala tanpa obat penurun panas. Seluruh alergi makanan wajib tercatat di profil kesehatan anak agar tampil di pengingat guru dan dapur.',
    referencedByAilsa: false,
  },
  {
    id: 'rule-4',
    branchId: 'cabang-batu',
    code: 'PER-04',
    title: 'Etika Komunikasi Resmi melalui Balita Connect',
    category: 'Komunikasi',
    effectiveDate: '2026-07-15',
    summary:
      'Komunikasi operasional anak dan izin ketidakhadiran dipusatkan di Balita Connect agar tercatat rapi dan tidak tercecer di grup pesan pribadi.',
    content:
      'Pemberitahuan izin sakit, titipan obat non-resep, atau pertanyaan aktivitas kelas disampaikan melalui kanal Pesan di Balita Connect pada jam kerja 07.30-16.00 WIB. Guru membalas pesan saat tidak sedang mendampingi masa kerja Montessori anak.',
    referencedByAilsa: false,
  },
];

export const INITIAL_PARENT_FEEDBACKS: ParentFeedback[] = [
  {
    id: 'fb-1',
    branchId: 'cabang-malang',
    childId: 'anak-1',
    parentName: 'Ibu Ratna Dewi Kusuma',
    date: '2026-11-26',
    category: 'Camilan & Alergi',
    priority: 'Tinggi',
    message:
      'Terima kasih label bebas kacang selalu ditempel pada kotak camilan Alya. Mohon daftar menu camilan mingguan juga dibagikan setiap hari Jumat agar kami bisa menyesuaikan bekal rumah.',
    status: 'Ditindaklanjuti',
    followUpNote: 'Sudah dikoordinasikan dengan dapur cabang untuk publikasi menu setiap Jumat via Pengumuman Balita Connect.',
    handlerName: 'Ibu Rini Rahmawati, S.Pd',
  },
  {
    id: 'fb-2',
    branchId: 'cabang-malang',
    childId: 'anak-2',
    parentName: 'Bapak Hendra Wijaya',
    date: '2026-11-25',
    category: 'Fasilitas',
    priority: 'Sedang',
    message:
      'Area parkir pengantaran pukul 07.45 cukup padat saat hujan. Mohon tambahan petugas penyambut dengan payung di sisi gerbang barat.',
    status: 'Baru',
  },
  {
    id: 'fb-3',
    branchId: 'cabang-malang',
    childId: 'anak-3',
    parentName: 'Ibu Dewi Lestari',
    date: '2026-11-22',
    category: 'Akademik',
    priority: 'Rendah',
    message:
      'Saran kegiatan di rumah pada Daily Report sangat membantu Citra berlatih menuang air sendiri di rumah. Mohon tetap dipertahankan.',
    status: 'Selesai',
    followUpNote: 'Diteruskan sebagai apresiasi ke tim guru Toddler & Playgroup.',
    handlerName: 'Ibu Sari Wulandari',
  },
  {
    id: 'fb-4',
    branchId: 'cabang-batu',
    childId: 'anak-9',
    parentName: 'Ibu Dian Anggraini',
    date: '2026-11-24',
    category: 'Komunikasi',
    priority: 'Sedang',
    message:
      'Mohon informasi jadwal kegiatan luar ruang Cabang Batu dikirim H-3 agar orang tua sempat menyiapkan topi dan baju ganti.',
    status: 'Ditinjau',
    followUpNote: 'Akan dijadikan standar pengumuman cabang mulai Desember 2026.',
    handlerName: 'Ibu Laila Fitria, S.Psi',
  },
];

export const INITIAL_TEACHER_REFLECTIONS: TeacherReflection[] = [
  {
    id: 'ref-1',
    branchId: 'cabang-malang',
    staffId: 'staf-3',
    teacherName: 'Ibu Sari Wulandari',
    program: 'Playgroup',
    periodLabel: 'Pekan 4 · November 2026',
    date: '2026-11-27',
    wentWell:
      'Transisi dari lingkaran pagi ke masa kerja Montessori berlangsung tenang; 7 dari 8 anak memilih apparatus secara mandiri tanpa menunggu arahan.',
    classChallenge:
      'Dua anak Toddler masih sering berebut teko keramik di rak Practical Life pada 15 menit pertama.',
    environmentAdjustment:
      'Menambah 1 set baki menuang air versi cangkir kecil di rak paling bawah agar anak usia 2 tahun memiliki pilihan setara.',
    nextPlan:
      'Memperkenalkan presentasi kelompok kecil Grace & Courtesy tentang cara meminta giliran bekerja.',
    principalFeedback:
      'Penyesuaian rak bawah sangat tepat. Pastikan stok teko kecil sudah dicek keamanannya sebelum Senin pagi.',
  },
  {
    id: 'ref-2',
    branchId: 'cabang-malang',
    staffId: 'staf-4',
    teacherName: 'Ibu Dita Prameswari',
    program: 'TK A',
    periodLabel: 'Pekan 4 · November 2026',
    date: '2026-11-26',
    wentWell:
      'Antusiasme anak pada Huruf Amplas dan Batang Bilangan meningkat tajam saat dipasangkan dengan kartu tema Lingkunganku.',
    classChallenge:
      'Dokumentasi foto pada jam puncak kerja sering tertunda sehingga input Daily Report menumpuk menjelang pukul 14.00.',
    environmentAdjustment:
      'Menyiapkan jadwal rotasi foto singkat pukul 09.15 bersama asisten kelas agar minimal 1 foto per anak siap sebelum makan siang.',
    nextPlan:
      'Menyelesaikan draf narasi rapor 6 aspek PAUD untuk Bima dan Farel.',
  },
  {
    id: 'ref-3',
    branchId: 'cabang-batu',
    staffId: 'staf-6',
    teacherName: 'Ibu Laila Fitria, S.Psi',
    program: 'TK A',
    periodLabel: 'Pekan 4 · November 2026',
    date: '2026-11-25',
    wentWell:
      'Kegiatan kebun herbal membuat anak-anak lebih disiplin mencuci tangan dan merapikan sepatu setelah bermain luar.',
    classChallenge:
      'Perlu tambahan label nama tanaman berhuruf besar agar anak bisa berlatih membaca fonetik di luar ruangan.',
    environmentAdjustment:
      'Membuat papan nama kayu berlaminasi untuk 6 jenis tanaman herbal di halaman Cabang Batu.',
    nextPlan:
      'Mengundang orang tua pada sesi panen mini awal Desember.',
  },
];

export const INITIAL_POINT_AWARDS: ClassPointAward[] = [
  {
    id: 'pts-1',
    branchId: 'cabang-malang',
    childId: 'anak-1',
    date: '2026-11-27',
    valueTag: 'Empati Teman',
    points: 10,
    reason: 'Membantu teman baru menggulung karpet kerja Montessori dengan sabar.',
    givenBy: 'Ibu Sari Wulandari',
  },
  {
    id: 'pts-2',
    branchId: 'cabang-malang',
    childId: 'anak-2',
    date: '2026-11-27',
    valueTag: 'Fokus Kerja',
    points: 10,
    reason: 'Menyelesaikan latihan Huruf Amplas dan Batang Bilangan dengan tekun selama 45 menit.',
    givenBy: 'Ibu Dita Prameswari',
  },
  {
    id: 'pts-3',
    branchId: 'cabang-malang',
    childId: 'anak-4',
    date: '2026-11-26',
    valueTag: 'Grace & Courtesy',
    points: 10,
    reason: 'Memimpin doa lingkaran pagi dan mempersilakan teman lewat dengan sopan.',
    givenBy: 'Ibu Dita Prameswari',
  },
  {
    id: 'pts-4',
    branchId: 'cabang-malang',
    childId: 'anak-3',
    date: '2026-11-26',
    valueTag: 'Kemandirian',
    points: 5,
    reason: 'Menaruh sepatu di loker sendiri saat kedatangan pagi.',
    givenBy: 'Ibu Sari Wulandari',
  },
  {
    id: 'pts-5',
    branchId: 'cabang-batu',
    childId: 'anak-10',
    date: '2026-11-26',
    valueTag: 'Kerapian Apparatus',
    points: 10,
    reason: 'Mengembalikan seluruh peralatan menyiram tanaman ke rak dalam keadaan kering.',
    givenBy: 'Ibu Laila Fitria, S.Psi',
  },
  {
    id: 'pts-6',
    branchId: 'cabang-surabaya',
    childId: 'anak-12',
    date: '2026-11-25',
    valueTag: 'Fokus Kerja',
    points: 10,
    reason: 'Menyelesaikan papan penjumlahan Addition Strip Board secara mandiri.',
    givenBy: 'Ibu Laila Fitria, S.Psi',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    branchId: 'cabang-malang',
    timestamp: '2026-11-27 14:35',
    actorName: 'Ibu Rini Rahmawati, S.Pd',
    actorRole: 'Kepala Sekolah',
    module: 'Daily Reports',
    action: 'Terbitkan',
    targetLabel: 'Daily Report · Alya Putri Maharani',
    detail: 'Memenuhi 3 syarat terbit (fasilitator, Menara Merah Muda berbintang, 2 foto) dan tampil di Balita Connect.',
    isChildDataAccess: true,
  },
  {
    id: 'aud-2',
    branchId: 'cabang-malang',
    timestamp: '2026-11-27 11:20',
    actorName: 'Ibu Sari Wulandari',
    actorRole: 'Guru Kelas',
    module: 'Anak',
    action: 'Akses Data Anak',
    targetLabel: 'Profil Kesehatan · Farel Aditya Nugroho',
    detail: 'Membuka tab Kesehatan & Alergi untuk verifikasi menu camilan bebas makanan laut.',
    isChildDataAccess: true,
  },
  {
    id: 'aud-3',
    branchId: 'cabang-malang',
    timestamp: '2026-11-27 09:48',
    actorName: 'Bapak Dimas Prasetyo, S.E.',
    actorRole: 'Staf Keuangan',
    module: 'Keuangan',
    action: 'Setujui',
    targetLabel: 'INV-MLG-202611-001 · Alya Putri Maharani',
    detail: 'Konfirmasi pelunasan SPP Rp1.850.000 tercatat ke Buku Kas dengan sourceType: tagihan.',
    isChildDataAccess: false,
  },
  {
    id: 'aud-4',
    branchId: 'cabang-malang',
    timestamp: '2026-11-26 16:15',
    actorName: 'Ibu Rini Rahmawati, S.Pd',
    actorRole: 'Kepala Sekolah',
    module: 'Rapor',
    action: 'Terbitkan',
    targetLabel: 'Rapor Semester Ganjil · Alya Putri Maharani',
    detail: 'Menyetujui narasi 6 aspek PAUD dan menerbitkan rapor digital ke Balita Connect.',
    isChildDataAccess: true,
  },
  {
    id: 'aud-5',
    branchId: 'cabang-batu',
    timestamp: '2026-11-26 13:10',
    actorName: 'Ibu Laila Fitria, S.Psi',
    actorRole: 'Koordinator Akademik',
    module: 'Peraturan',
    action: 'Ubah',
    targetLabel: 'PER-04 · Etika Komunikasi Balita Connect',
    detail: 'Memperbarui jam respons pesan guru pada dokumen tata tertib Cabang Batu.',
    isChildDataAccess: false,
  },
  {
    id: 'aud-6',
    branchId: 'cabang-surabaya',
    timestamp: '2026-11-25 10:05',
    actorName: 'Ibu Nadia Kartika, M.Pd',
    actorRole: 'Owner',
    module: 'Investor',
    action: 'Akses Data Anak',
    targetLabel: 'Konsolidasi Pertumbuhan 3 Cabang',
    detail: 'Membuka ringkasan baca-saja pertumbuhan siswa aktif dan arus kas per cabang.',
    isChildDataAccess: false,
  },
];
