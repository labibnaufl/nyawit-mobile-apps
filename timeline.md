# Timeline Eksekusi Penyelesaian Aplikasi, Pengujian, dan Skripsi

## Metadata

- **Periode eksekusi:** 24 Desember 2026 sampai 25 Januari 2027.
- **Status awal:** draf skripsi hampir selesai. Implementasi aplikasi, pembuatan data, pengujian, analisis, dan pelaporan akhir masih harus diselesaikan.
- **Batas waktu:** 25 Januari 2027 adalah buffer untuk revisi, administrasi, dan pengumpulan. Tanggal ini bukan hari coding terakhir dan tidak boleh dijadikan alasan untuk menunda implementasi inti.
- **Tujuan dokumen:** mengatur urutan kerja, pekerjaan paralel, alokasi waktu uji, keluaran tiap fase, dan kriteria keluar agar seluruh pekerjaan inti selesai sebelum buffer akhir.
- **Dokumen terkait:** `Planning.md` menjadi acuan arsitektur aplikasi, sedangkan `testing_skripsi.md` menjadi acuan metodologi pengujian. Timeline ini tetap mandiri sebagai jadwal eksekusi dan tidak menggantikan rincian desain atau metodologi tersebut.

## 1. Hasil akhir yang harus tercapai

Pada akhir periode, hasil yang ditargetkan adalah:

1. Aplikasi M1 dan M2 telah dibekukan, termasuk build dan konfigurasi yang dipakai untuk pengujian resmi.
2. Dataset sintetis deterministik untuk development, pilot, dan final tersedia secara terpisah, masing-masing dengan manifest ground truth.
3. Pengujian inti A1, A2, B1, B2, B3, dan B4 selesai dengan bukti yang dapat ditelusuri.
4. Pengujian otorisasi B5 tetap dikerjakan. Pengujian beban berat atau RPS tinggi merupakan pekerjaan sekunder, bukan syarat yang boleh mengalahkan kebenaran fungsi inti.
5. Bukti mentah, log, manifest, identitas run, konfigurasi, dan artefak pendukung tersimpan rapi serta dapat dikaitkan dengan setiap hasil.
6. Analisis selesai dan menghasilkan metrik, tabel, gambar, serta statistik yang dapat direproduksi dari artefak mentah.
7. Laporan akhir selesai, mencakup hasil, pembahasan, kesimpulan, keterbatasan, dan rujukan bukti.

Tidak ada hasil eksperimen yang boleh ditulis sebelum run berinstrumen menghasilkannya. Data hasil eksperimen tidak boleh dibuat manual untuk mengisi tabel atau memperbaiki kesimpulan.

## 2. Prioritas dan batas ruang lingkup

### 2.1 Prioritas utama

Prioritas pertama adalah kebenaran fungsi, kualitas bukti, dan selesainya laporan. Urutan keputusan saat waktu menekan adalah:

1. Pertahankan kebenaran sinkronisasi, backfill, cursor, pruning, idempotency, penyelesaian konflik, otorisasi, dan ground truth independen.
2. Pertahankan pengujian inti A1, A2, B1 sampai B4, serta otorisasi B5 dan kondisi kontrolnya.
3. Pertahankan instrumentasi dan bukti mentah yang membuat hasil dapat diperiksa.
4. Kurangi kombinasi profil jaringan atau pekerjaan beban B5 sekunder jika waktu tidak cukup.
5. Hentikan lebih dahulu polish UI yang tidak berkaitan dengan pengujian dan fitur tambahan di luar M1/M2.

### 2.2 Ruang lingkup aplikasi yang dibangun

Ruang lingkup implementasi meliputi:

- Autentikasi JWT pada mobile.
- Initial sync dan incremental sync berbasis delta cursor.
- Penyimpanan SQLite untuk data mentah 30 hari dan agregat harian untuk hari ke-31 sampai ke-90, termasuk pruning sesuai ruang lingkup M2.
- Dashboard sederhana untuk monitoring dan alerts.
- Grafik wajib berupa data mentah 7H dan 30H serta agregat 90H.
- Perilaku offline dan pemulihan setelah restart.
- Outbox dan resolve.
- Idempotency untuk mencegah efek ganda.
- Penyelesaian konflik server-wins.
- Resolve dan pencatatan AdminLog dalam satu transaksi bersama.
- Sync Center sederhana untuk melihat status dan masalah sinkronisasi.
- Otorisasi stasiun dan index yang diperlukan oleh alur inti.
- Instrumentasi untuk run, sinkronisasi, backfill, konflik, dan bukti pendukung pengujian.

### 2.3 Pekerjaan yang ditunda

Pekerjaan berikut tidak boleh mengambil waktu dari penyelesaian inti selama periode ini:

- Foto M3.
- Peta dan push notification M4.
- Dukungan iOS.
- Fitur admin tambahan di luar kebutuhan pengujian.
- Polish UI yang tidak berkaitan langsung dengan skenario uji.
- Pengujian RPS atau beban berat yang melebihi kebutuhan otorisasi B5 dan workload performa yang masih layak dikerjakan setelah prioritas inti aman.

## 3. Workstream dan aturan kerja paralel

### 3.1 Workstream

| Workstream | Tanggung jawab utama | Keluaran yang harus tersedia |
|---|---|---|
| Backend dan mobile app | Menyelesaikan M1/M2, sinkronisasi, penyimpanan, UI sederhana, outbox, resolve, konflik, otorisasi, index, dan instrumentasi | Build aplikasi dan backend yang dibekukan untuk run resmi |
| Data dan ground truth | Membuat generator deterministik, kasus batas, pemisahan dataset, dan manifest | Dataset development, pilot, dan final beserta manifest ground truth |
| Hardware dan transport | Memvalidasi ESP32, MicroSD, MQTT, HTTP, server LAN, sinkronisasi jam, dan packet capture | Jalur hardware dan transport yang tervalidasi serta bukti pendukungnya |
| Pengujian dan bukti | Menjaga matriks uji, kriteria lulus, pilot, run resmi, run-ID, kontrol, repetisi, dan penyimpanan artefak | Hasil run yang valid, bukti mentah terorganisasi, dan catatan run gagal atau negatif |
| Penulisan laporan | Menyelesaikan bagian metode yang sudah stabil, analisis, hasil, pembahasan, kesimpulan, keterbatasan, dan rujukan bukti | Laporan akhir yang konsisten dengan artefak dan hasil run |

### 3.2 Pekerjaan yang berjalan bersamaan

- Pembuatan data dan instrumentasi berjalan bersama pengembangan aplikasi, bukan menunggu aplikasi selesai.
- A1 dan A2 boleh dimulai sebelum mobile selesai selama prosedur, kontrol, dan bukti yang dibutuhkan sudah tersedia.
- Backfill panjang boleh berjalan sambil menulis laporan setelah prosedurnya terbukti andal pada pilot. Penulisan tidak boleh mengganggu pencatatan atau kontrol run.
- Pada alokasi A2, jendela menunggu dan pemulihan dapat dipakai untuk B1/B2 jika sumber daya, konfigurasi, dan kontrol run tetap terpisah.
- B1 sampai B4 dapat diselingi sesuai alokasi 11 sampai 15 Januari, tetapi tidak boleh mengubah kondisi run terkontrol yang sedang berlangsung.
- Bagian laporan yang sudah stabil dapat ditulis lebih awal. Hasil, angka, dan kesimpulan eksperimen hanya boleh ditulis dari run resmi yang valid.

### 3.3 Aturan freeze dan run resmi

- Pengujian resmi tidak dimulai sebelum aplikasi, build, dataset, konfigurasi, profil jaringan, repetisi, dan kriteria lulus dibekukan pada fase 6 sampai 8 Januari.
- Build yang sama harus digunakan untuk seluruh run resmi. Hasil Expo Go atau development tidak boleh dicampur dengan hasil release.
- Perubahan setelah freeze mewajibkan pengulangan seluruh run resmi yang terdampak. Perubahan tersebut harus dicatat bersama alasan dan cakupan dampaknya.
- Run tanpa run-ID, ground truth, instrumentasi, atau kontrol yang disyaratkan tidak dihitung sebagai bukti resmi.

## 4. Milestone utama

| Tanggal | Fokus | Deliverable | Kriteria keluar |
|---|---|---|---|
| 24-26 Desember 2026 | Freeze ruang lingkup, matriks uji, kontrak dataset, pilihan library, validasi perangkat, dan desain instrumentasi | Matriks uji dan kriteria lulus, kontrak dataset, keputusan library, hasil validasi perangkat, desain run-ID | Tidak ada keputusan mendasar yang masih terbuka dan seluruh jalur validasi awal dapat digunakan |
| 27-31 Desember 2026 | Penyelesaian M1, generator data, manifest, serta awal A1 dan pilot A2 kecil | M1 berfungsi, generator lebih dari 90 hari, tiga dataset terpisah, manifest ground truth, bukti awal A1/A2 | Alur M1 dan grafik wajib bekerja, kasus data dapat direproduksi, A1 telah dimulai, dan pilot A2 kecil telah dijalankan |
| 1-5 Januari 2027 | Penyelesaian M2 dan pilot B1 sampai B5 | Delta sync, pruning, outbox, resolve transaksional, idempotency, server-wins, Sync Center, index, otorisasi stasiun, dan bukti pilot | Jalur M2 end-to-end dan tiga kasus penerimaan alert bekerja pada pilot |
| 6-8 Januari 2027 | Full pilot seluruh skenario, validasi instrumentasi dan ground truth, perbaikan blocker, lalu freeze | Build, dataset, konfigurasi, profil jaringan, repetisi, dan kriteria lulus yang dibekukan | Semua skenario telah dipilotkan, instrumentasi dan ground truth dipercaya, tidak ada blocker, dan paket freeze siap untuk run resmi |
| 9-17 Januari 2027 | Run resmi A1 sampai B5, outage panjang, repetisi, dan rerun | Artefak resmi dengan run-ID, hasil A1/A2/B1-B4, otorisasi B5, serta bukti performa yang layak | Bukti inti lengkap, run tidak valid atau gagal telah diulang sesuai kebutuhan, dan bukti yang hilang telah dilengkapi |
| 18-20 Januari 2027 | Validasi artefak, pembersihan dan analisis data, perhitungan metrik, serta pembuatan tabel dan gambar | Data analisis, metrik, tabel, gambar, statistik, dan catatan hasil negatif | Setiap hasil dapat ditelusuri ke run-ID dan analisis dapat direproduksi dari artefak mentah |
| 21-24 Januari 2027 | Penulisan hasil, pembahasan, kesimpulan, keterbatasan, rujukan bukti, dan finalisasi laporan | Kandidat laporan akhir yang lengkap dan konsisten dengan analisis | Semua bagian inti terisi, rujukan bukti jelas, dan tidak ada klaim tanpa dukungan artefak |
| 25 Januari 2027 | Buffer revisi, administrasi, dan pengumpulan | Revisi akhir serta berkas administrasi dan pengumpulan | Pekerjaan administrasi selesai tanpa implementasi inti baru dan tanpa pengujian inti yang tertunda |

## 5. Rincian fase eksekusi

### Fase 1: 24-26 Desember 2026, kunci keputusan dan siapkan pengukuran

**Pekerjaan:**

1. Bekukan ruang lingkup M1/M2, daftar test-ID, matriks uji, dan kriteria lulus setiap skenario.
2. Tetapkan kontrak dataset, struktur manifest ground truth, serta pemisahan development, pilot, dan final.
3. Pilih dan bekukan library Expo, chart, JWT, dan testing yang akan digunakan. Setelah dipilih, perubahan harus berdasarkan blocker nyata, bukan preferensi tambahan.
4. Validasi perangkat Android fisik, server LAN, ESP32, MicroSD, sinkronisasi jam, dan packet capture.
5. Rancang logging berbasis run-ID dan instrumentasi agar setiap run dapat dikaitkan dengan build, dataset, konfigurasi, waktu, dan bukti mentahnya.
6. Mulai pilot kecil MQTT, HTTP, dan backfill untuk menemukan masalah prosedur lebih awal.

**Deliverable:** ruang lingkup dan matriks uji beku, kontrak dataset, keputusan library, catatan validasi perangkat, desain run-ID, serta catatan pilot awal.

**Kriteria keluar:** Android fisik dapat berkomunikasi dengan server LAN, jalur ESP32/MicroSD dan MQTT/HTTP tervalidasi, jam dan packet capture siap, kontrak data jelas, serta desain instrumentasi cukup untuk mendukung pilot berikutnya.

### Fase 2: 27-31 Desember 2026, selesaikan M1 dan bangun data deterministik

**Pekerjaan aplikasi:**

1. Selesaikan autentikasi JWT, initial sync, penyimpanan SQLite, UI offline sederhana, dashboard, monitoring, dan alerts.
2. Sediakan grafik wajib untuk data mentah 7H dan 30H serta agregat 90H.
3. Pastikan data mentah 30 hari dan agregat harian hari ke-31 sampai ke-90 dapat dipakai oleh alur M1 sesuai kontrak penyimpanan.
4. Lanjutkan instrumentasi bersama implementasi, bukan setelah seluruh fitur selesai.

**Pekerjaan data:**

1. Bangun generator sintetis deterministik yang mencakup rentang lebih dari 90 hari.
2. Sertakan batas hari ke-30, ke-31, ke-90, dan lebih dari 90 hari.
3. Sertakan dua stasiun, alert aktif dan resolved, serta kasus backdated, duplicate, threshold, dan offline.
4. Buat manifest ground truth yang menjelaskan isi dataset dan hasil yang diharapkan tanpa menggantikan hasil run.
5. Pisahkan dataset development, pilot, dan final agar debugging tidak mencemari pengujian resmi.

**Pekerjaan pengujian:** mulai A1 dan jalankan pilot A2 berskala kecil untuk menguji prosedur, logging, backfill, dan pemulihan sebelum durasi panjang dijadwalkan.

**Deliverable:** M1 yang dapat dipilotkan, generator dan manifest, tiga kelompok dataset, serta bukti awal A1 dan A2.

**Kriteria keluar:** alur M1 berfungsi dengan grafik wajib, generator mereproduksi kasus dan batas yang sama dari input yang sama, manifest tersedia untuk setiap dataset, A1 telah dimulai, dan pilot A2 kecil telah memberi dasar untuk memperbaiki prosedur.

### Fase 3: 1-5 Januari 2027, selesaikan M2 dan buktikan alur end-to-end

**Pekerjaan:**

1. Selesaikan delta cursor sync, pruning, outbox, idempotency, dan penyelesaian konflik server-wins.
2. Implementasikan resolve dan AdminLog dalam transaksi bersama.
3. Selesaikan Sync Center sederhana, index yang diperlukan, dan otorisasi stasiun.
4. Jalankan pilot B1, B2, B3, B4, dan B5 untuk memeriksa prosedur serta bukti, bukan untuk menggantikan run resmi.
5. Mulai pekerjaan backfill panjang yang sudah terbukti layak melalui pilot, sambil melanjutkan penulisan bagian laporan yang stabil.
6. Perbaiki masalah yang menghalangi kebenaran sinkronisasi, backfill, cursor, pruning, idempotency, konflik, atau otorisasi sebelum menambah skenario sekunder.

**Deliverable:** seluruh fungsi M2, bukti pilot B1 sampai B5, dan prosedur backfill panjang yang layak digunakan.

**Kriteria keluar:** jalur M2 end-to-end bekerja pada pilot dan tiga kasus penerimaan alert yang ditetapkan dalam matriks uji berhasil dipilotkan. Jika kriteria ini belum tercapai pada 5 Januari, aturan kontingensi pada bagian 9 berlaku.

### Fase 4: 6-8 Januari 2027, full pilot dan freeze resmi

**Pekerjaan:**

1. Pilotkan seluruh skenario secara penuh, termasuk alur pendek dan panjang yang akan dipakai pada run resmi.
2. Validasi instrumentasi terhadap kebutuhan metrik dan cocokkan hasil dengan ground truth.
3. Perbaiki blocker saja. Fitur tambahan, polish UI, dan perubahan yang tidak diperlukan untuk validitas pengujian ditunda.
4. Tentukan jumlah repetisi resmi berdasarkan hasil pilot dan waktu yang tersedia, lalu catat alasannya.
5. Bekukan aplikasi, build, dataset final, konfigurasi, profil jaringan, repetisi, dan kriteria lulus.
6. Pastikan build yang dibekukan adalah build yang akan digunakan pada semua run resmi dan pisahkan tegas hasil development dari release.

**Deliverable:** laporan kesiapan pilot, daftar perbaikan blocker, keputusan repetisi, dan paket freeze yang lengkap.

**Kriteria keluar:** seluruh skenario telah dipilotkan, instrumentasi dan ground truth dapat dipercaya, tidak ada blocker inti, serta semua komponen freeze terdokumentasi. Run resmi hanya boleh dimulai setelah kondisi ini terpenuhi.

### Fase 5: 9-17 Januari 2027, run resmi, repetisi, dan pengulangan

Gunakan subalokasi berikut sebagai rencana kerja, bukan sebagai izin mengurangi kontrol atau mengabaikan skenario wajib.

| Tanggal | Alokasi utama | Pekerjaan paralel yang diperbolehkan | Keluaran harian yang harus diamankan |
|---|---|---|---|
| 9-10 Januari | Fokus A1 | Persiapan dan pemeriksaan kontrol A2 tanpa mengubah paket freeze | Run A1 valid, log dan artefak ber-run-ID, catatan run yang perlu diulang |
| 11-14 Januari | A2 untuk backfill pendek dan panjang | Gunakan jendela menunggu atau pemulihan untuk B1/B2 hanya jika tidak mengganggu kontrol A2 | Artefak A2 berkelanjutan, status pemulihan, serta bukti B1/B2 yang terpisah dan valid |
| 11-15 Januari | B1 sampai B4 diselingi dengan pekerjaan A2 sesuai kesiapan | Penyusunan bukti dan penulisan bagian yang stabil selama run berjalan | Hasil B1-B4 dengan kontrol lengkap, tanpa pencampuran konfigurasi atau build |
| 16 Januari | Otorisasi B5 dan workload performa yang masih layak | Pemeriksaan kelengkapan bukti inti dan daftar rerun | Bukti otorisasi B5 serta bukti performa sekunder yang berhasil dikerjakan |
| 17 Januari | Pengulangan run tidak valid atau gagal dan pelengkapan bukti yang hilang | Penataan artefak dan verifikasi run-ID | Daftar bukti inti lengkap dan catatan jelas untuk setiap pengulangan |

**Aturan pelaksanaan:**

- Durasi A2 dihitung sebagai waktu run nyata, termasuk outage dan pemulihan yang dipersyaratkan prosedur, bukan hanya waktu operator sedang memperhatikan perangkat.
- Backfill panjang dapat berjalan saat menulis, tetapi pencatatan dan kondisi kontrol tetap harus dijaga.
- Run yang tidak valid tidak dihapus dari catatan. Simpan alasan, bukti, dan hubungan dengan run penggantinya.
- Hasil negatif tetap disimpan dan tidak diganti dengan data buatan.
- Pekerjaan beban B5 sekunder tidak boleh menunda pengulangan bukti inti.

**Deliverable:** seluruh artefak resmi A1, A2, B1 sampai B4, otorisasi B5, catatan repetisi dan rerun, serta bukti performa tambahan yang layak.

**Kriteria keluar:** bukti inti lengkap dan tervalidasi, setiap run resmi memiliki identitas serta kontrol yang sesuai, run bermasalah telah diulang sesuai kebutuhan, dan tidak ada bukti wajib yang masih hilang.

### Fase 6: 18-20 Januari 2027, analisis dan reproduktibilitas

**Pekerjaan:**

1. Validasi artefak, run-ID, kelengkapan log, manifest, dan hubungan antara hasil dengan konfigurasi run.
2. Bersihkan data secara terdokumentasi tanpa menghapus bukti mentah atau menyembunyikan hasil negatif.
3. Hitung metrik dan statistik sesuai metodologi serta kemampuan data yang benar-benar terkumpul.
4. Buat tabel dan gambar dari data hasil run, bukan dari angka yang diketik manual tanpa sumber.
5. Catat keterbatasan akibat jumlah run panjang, run tidak valid, atau pengurangan skenario sekunder.

**Deliverable:** data analisis, metrik, statistik, tabel, gambar, serta catatan pembersihan dan hasil negatif.

**Kriteria keluar:** setiap angka dan gambar dapat ditelusuri ke run-ID, analisis dapat diulang dari artefak mentah, dan hasil negatif maupun keterbatasan tetap terdokumentasi.

### Fase 7: 21-24 Januari 2027, finalisasi laporan

**Pekerjaan:**

1. Tulis hasil berdasarkan tabel, gambar, dan statistik yang telah divalidasi.
2. Tulis pembahasan yang membedakan temuan, interpretasi, dan keterbatasan.
3. Tulis kesimpulan yang hanya mencakup klaim yang didukung bukti.
4. Jelaskan keterbatasan, termasuk penggunaan data sintetis dan batas klaim statistik untuk run outage panjang jika jumlahnya terbatas.
5. Tambahkan rujukan ke bukti atau artefak yang relevan dan periksa konsistensi seluruh laporan.

**Deliverable:** kandidat laporan akhir lengkap dengan hasil, pembahasan, kesimpulan, keterbatasan, dan rujukan bukti.

**Kriteria keluar:** tidak ada bagian inti yang kosong, semua klaim memiliki dasar bukti, istilah dan angka konsisten, serta laporan siap masuk tahap revisi administratif akhir.

### Fase 8: 25 Januari 2027, buffer saja

**Pekerjaan yang diperbolehkan:** revisi redaksional atau format, koreksi administratif, pemeriksaan kelengkapan berkas, dan pengumpulan.

**Pekerjaan yang tidak direncanakan:** coding inti, penambahan fitur, run resmi baru, atau perbaikan implementasi yang seharusnya selesai sebelum freeze.

**Deliverable:** revisi akhir dan berkas pengumpulan yang lengkap.

**Kriteria keluar:** kebutuhan administrasi selesai dan laporan final siap dikumpulkan tanpa pekerjaan inti yang tertunda.

## 6. Strategi data dan ground truth

Pengujian tidak menunggu 90 hari kalender nyata. Generator membuat rentang data sintetis lebih dari 90 hari secara deterministik sehingga batas penyimpanan, agregasi, pruning, backfill, dan konflik dapat diuji dalam periode satu bulan.

Aturan penggunaan data:

1. **Dataset development** dipakai untuk debugging dan pengembangan. Dataset ini tidak menjadi sumber hasil resmi.
2. **Dataset pilot** dipakai untuk memvalidasi prosedur, instrumentasi, kontrol, dan kelayakan repetisi. Hasil pilot tidak dicampur dengan hasil resmi.
3. **Dataset final** dibekukan untuk run resmi dan tidak diubah setelah freeze tanpa kewajiban mengulang run yang terdampak.
4. Setiap dataset memiliki manifest ground truth yang independen dari hasil aplikasi. Manifest menjelaskan kasus, batas, stasiun, alert, dan kejadian yang sengaja dibentuk.
5. Semua dataset dan hasilnya diberi label sebagai data sintetis. Data tersebut tidak boleh diklaim sebagai observasi lapangan.
6. Data hasil eksperimen berasal dari run berinstrumen. Generator hanya membentuk kondisi masukan dan ground truth, bukan mengarang keluaran eksperimen.
7. Ground truth independen, kebenaran pengujian inti, dan kondisi kontrol tidak boleh dikorbankan untuk menambah jumlah skenario.

## 7. Anggaran waktu pengujian dan repetisi

### 7.1 Prinsip repetisi

Angka 30 run per kombinasi hanya titik awal untuk transaksi pendek. Angka ini bukan kewajiban universal untuk semua pengujian dan tidak boleh diterapkan mentah pada outage atau backfill panjang.

Jumlah repetisi resmi harus dipilih dan dijustifikasi sebelum pengujian resmi berdasarkan:

- Variasi dan kestabilan hasil pilot.
- Durasi setiap skenario.
- Waktu pemulihan dan pengulangan yang tersedia.
- Kebutuhan kontrol dan keabsahan bukti.
- Batas klaim statistik yang realistis.

Timeline ini tidak menetapkan jumlah sampel akhir. Keputusan tersebut merupakan bagian dari freeze pada 6 sampai 8 Januari.

### 7.2 Beban waktu A2

Untuk satu set A2, durasi 1 jam + 6 jam + 24 jam menghasilkan **31 jam per set**. Tiga set membutuhkan **93 jam**, belum termasuk waktu pemulihan, rerun, validasi artefak, dan penanganan kegagalan.

Konsekuensi penjadwalannya:

- A2 harus dimulai melalui pilot kecil lebih awal dan direncanakan sebagai pekerjaan yang memakai waktu kalender nyata.
- Backfill panjang yang sudah andal dapat berjalan bersama penulisan atau pekerjaan uji lain yang tidak mengganggu kontrol.
- Waktu tunggu dan pemulihan perlu dimanfaatkan untuk B1/B2 bila pemisahan kontrol dapat dijamin.
- Tanggal 17 Januari tetap disediakan untuk pengulangan run tidak valid atau gagal dan bukti yang hilang.
- Jumlah run outage panjang yang lebih sedikit membatasi klaim statistik. Keterbatasan ini harus ditulis, bukan ditutup dengan angka atau hasil buatan.

### 7.3 Saat waktu tidak cukup

Jika waktu mengetat, kurangi kombinasi profil jaringan atau pekerjaan beban B5 sekunder. Jangan mengurangi ground truth independen, kebenaran pengujian inti, atau kondisi kontrol. Otorisasi B5 tetap dikerjakan meskipun workload beban berat dikurangi atau dihapus.

## 8. Checklist prioritas 48 jam pertama, 24-25 Desember 2026

- [ ] Bekukan ruang lingkup, test-ID, matriks uji, dan kriteria lulus.
- [ ] Spesifikasikan kontrak serta pemisahan dataset development, pilot, dan final.
- [ ] Bangun versi awal generator deterministik dan manifest ground truth.
- [ ] Verifikasi Android fisik, server LAN, ESP32, MicroSD, sinkronisasi jam, dan packet capture.
- [ ] Pilih dan bekukan library Expo, chart, JWT, dan testing.
- [ ] Buat desain serta implementasi awal logging run-ID dan instrumentasi.
- [ ] Mulai pilot kecil MQTT, HTTP, dan backfill.
- [ ] Catat setiap blocker yang mengancam validasi M1, kualitas bukti, atau jadwal A2.

**Hasil yang diharapkan pada akhir 25 Desember:** tidak ada keputusan dasar yang menggantung, generator dan manifest mulai dapat dipakai, jalur perangkat dan transport telah diperiksa, run-ID tersedia untuk pilot, dan masalah awal sudah memiliki pemilik tindakan perbaikan.

## 9. Aturan kontingensi

1. **M2 belum end-to-end pada 5 Januari:** potong pekerjaan beban B5 sekunder dan polish UI lebih dahulu. Pindahkan waktu ke perbaikan jalur inti dan tiga kasus penerimaan alert.
2. **Instrumentasi belum dapat dipercaya pada 8 Januari:** jangan mulai run resmi sampai instrumentasi diperbaiki dan divalidasi ulang. Freeze tidak boleh dipakai untuk melegalkan bukti yang tidak dapat diperiksa.
3. **Tertinggal pada 17 Januari:** prioritaskan A1, A2, B1 sampai B4, serta otorisasi B5 dibandingkan pengujian beban berat. Gunakan waktu yang tersisa untuk bukti inti dan pengulangan yang diperlukan.
4. **Run resmi terdampak perubahan setelah freeze:** ulangi seluruh run yang terdampak dan catat hubungan perubahan, run lama, dan run pengganti.
5. **Prosedur backfill panjang belum andal:** perbaiki melalui pilot sebelum menjadwalkannya sebagai run resmi. Paralelisasi dengan penulisan hanya dilakukan setelah prosedur dapat dipercaya.
6. **Skenario tambahan bersaing dengan kebenaran inti:** jangan pernah mengorbankan kebenaran backfill, cursor, pruning, idempotency, atau penyelesaian konflik hanya untuk mempertahankan skenario tambahan.
7. **Hasil tidak sesuai harapan:** simpan bukti dan hasil negatif, periksa penyebab melalui prosedur yang sah, lalu laporkan keterbatasannya. Jangan mengganti hasil dengan data yang dibuat manual.

## 10. Definition of Done pada 25 Januari 2027

Pekerjaan dinyatakan selesai hanya jika seluruh kondisi berikut terpenuhi:

- [ ] Aplikasi M1/M2, build, dan konfigurasi telah dibekukan serta tidak ada implementasi inti yang belum selesai.
- [ ] Dataset development, pilot, dan final tersimpan terpisah, bersifat sintetis deterministik, dan dilengkapi manifest ground truth.
- [ ] Seluruh bukti inti A1, A2, B1, B2, B3, dan B4 lengkap, terorganisasi, dan dapat ditelusuri melalui run-ID.
- [ ] Pengujian otorisasi B5 selesai. Pekerjaan beban berat yang tidak sempat dilakukan dicatat sebagai pekerjaan sekunder atau keterbatasan, bukan menggantikan otorisasi.
- [ ] Artefak mentah, log, manifest, konfigurasi, catatan rerun, dan hasil negatif tersimpan tanpa menghilangkan bukti yang tidak sesuai harapan.
- [ ] Analisis dapat direproduksi dari artefak mentah dan menghasilkan metrik, tabel, gambar, serta statistik yang konsisten.
- [ ] Bagian hasil, pembahasan, kesimpulan, dan keterbatasan telah ditulis berdasarkan bukti.
- [ ] Penggunaan data sintetis dijelaskan dengan jelas dan tidak diklaim sebagai observasi lapangan.
- [ ] Rujukan bukti dalam laporan dapat ditelusuri ke artefak yang tersimpan.
- [ ] Tidak ada pekerjaan inti yang ditunda ke 25 Januari. Tanggal tersebut hanya digunakan untuk revisi, administrasi, dan pengumpulan.
