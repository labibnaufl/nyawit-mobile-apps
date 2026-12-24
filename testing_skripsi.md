# Rencana Pengujian Tesis
## Keandalan Transmisi MQTT dan Sinkronisasi Offline-First pada Aplikasi Mobile Pemantauan Lahan Gambut

### Status dokumen

Dokumen ini adalah rancangan metodologi pengujian yang dapat dikembangkan menjadi bab metodologi penelitian. Dokumen ini belum merupakan laporan hasil. Seluruh target, ambang, dan kriteria lulus harus dibedakan dari hasil eksperimen. Target kehilangan data 0% pada pengujian pemulihan data adalah target pengujian, bukan hasil yang telah dicapai.

## 1. Judul Penelitian

### 1.1 Judul saat ini

**Implementasi dan Pengujian Keandalan Transmisi MQTT serta Aplikasi Mobile Offline-First Berbasis React Native Expo untuk Pemantauan Lahan Gambut**

Judul saat ini tetap dapat digunakan karena telah mencakup implementasi dan pengujian kedua bagian utama sistem.

### 1.2 Alternatif judul yang direkomendasikan

**Implementasi dan Evaluasi Keandalan MQTT serta Sinkronisasi Offline-First pada Aplikasi Mobile Pemantauan Lahan Gambut Berbasis React Native Expo**

Alternatif ini menegaskan evaluasi sinkronisasi offline-first sebagai objek penelitian yang setara dengan evaluasi MQTT. Penelitian mempunyai dua wilayah besar yang saling berhubungan, yaitu:

1. **Transportasi telemetri**, meliputi perbandingan MQTT dan HTTP, kualitas jaringan, persistensi data, serta pemulihan backlog perangkat.
2. **Aplikasi mobile offline-first**, meliputi ketersediaan data lokal, sinkronisasi berbasis cursor, retensi, outbox, idempotensi, penyelesaian konflik, dan keamanan akses berdasarkan stasiun.

Pemilihan judul akhir tidak mengubah ruang lingkup eksperimen dalam dokumen ini.

## 2. Konteks, Penilaian Awal, dan Ruang Lingkup

### 2.1 Konteks penelitian

Sistem pemantauan lahan gambut membutuhkan pengiriman data sensor yang tetap dapat ditelusuri ketika jaringan normal maupun ketika jaringan terganggu. Data tidak cukup hanya terkirim ke broker atau mendapat respons HTTP. Data juga harus tersimpan dengan benar di PostgreSQL, tidak menghasilkan baris ganda, dan dapat dipulihkan setelah perangkat kembali terhubung.

Pada sisi pengguna, aplikasi mobile harus tetap menyajikan data historis ketika perangkat offline. Aplikasi juga harus mampu melakukan sinkronisasi bertahap, menjalankan retensi lokal tanpa membuang data yang masih dibutuhkan, mengantrekan perubahan pengguna, serta menyelesaikan konflik secara konsisten. Oleh karena itu, pengujian diarahkan pada keandalan data dan perilaku sistem, bukan hanya pada tersedianya fitur.

### 2.2 Penilaian awal terhadap rencana

Konsep pengujian ini kuat dan layak untuk penelitian skripsi karena telah melampaui pengujian fitur. Rencana mencakup transportasi data, persistensi, pemulihan setelah gangguan, pengalaman offline, sinkronisasi, idempotensi, otorisasi, dan kinerja API.

Kesiapan metodologinya belum lengkap sampai hal-hal berikut ditetapkan sebelum eksperimen:

- variabel kontrol dan kondisi awal setiap run;
- sumber ground truth yang independen;
- rumus serta definisi operasional setiap metrik;
- jumlah repetisi dan unit analisis statistik;
- aturan penghentian, aturan validitas run, dan kriteria lulus atau gagal;
- prosedur penyimpanan data mentah agar setiap kesimpulan dapat diaudit.

Dokumen ini mengintegrasikan kebutuhan tersebut ke dalam setiap skenario. Tidak ada klaim bahwa suatu protokol lebih baik, bahwa kehilangan data telah mencapai 0%, atau bahwa suatu target kinerja telah terpenuhi sebelum eksperimen dilakukan.

### 2.3 Ruang lingkup

Pengujian mencakup:

1. Perbandingan Mosquitto MQTT QoS 1 dengan jalur `mqtt-ingest` terhadap HTTP `POST /api/readings` melalui `ingestTelemetry`.
2. Penyimpanan lokal ESP32 ke MicroSD selama pemutusan koneksi dan backfill setelah koneksi pulih.
3. Sinkronisasi awal dan penyajian data offline pada aplikasi React Native Expo Android.
4. Penyimpanan lokal dengan `expo-sqlite`, persistensi token dengan Expo SecureStore, dan navigasi dengan Expo Router.
5. API mobile HTTPS `/api/mobile/v1/*`, sinkronisasi berbasis cursor, retensi data, outbox idempoten, dan resolusi konflik server-wins.
6. Kinerja endpoint dan penerapan autentikasi serta otorisasi berdasarkan stasiun pada PostgreSQL dengan Prisma 7.7.

Retensi yang digunakan dalam rancangan adalah data mentah untuk 30 hari, agregat harian untuk hari ke-31 sampai ke-90, serta penanganan khusus alert dan outbox yang dijelaskan pada skenario B3 dan B4. Detail konfigurasi, versi, dan data uji harus dibekukan sebelum pelaksanaan.

Keamanan perangkat yang telah di-root atau sistem operasi yang telah dikompromikan berada di luar ruang lingkup, kecuali kemudian dirancang dan dijalankan sebagai pengujian tersendiri. Persistensi token di SecureStore tidak dengan sendirinya membuktikan keamanan menyeluruh.

## 3. Pertanyaan Penelitian

### RQ1: Transportasi telemetri

Bagaimana pengaruh penggunaan MQTT dibandingkan HTTP dan variasi kondisi jaringan terhadap latensi, overhead komunikasi, penggunaan kuota, dan Packet Delivery Ratio (PDR) sampai data telemetri diproses oleh sistem?

### RQ2: Pemulihan setelah gangguan

Seberapa lengkap dan berintegritas proses backfill setelah gangguan koneksi, serta bagaimana tingkat kehilangan data, kecepatan pemulihan, duplikasi, dan perilaku pemulihan ketika gangguan kembali terjadi?

### RQ3: Ketersediaan dan konsistensi offline-first

Bagaimana aplikasi mobile mempertahankan ketersediaan dan konsistensi data pada kondisi offline, restart aplikasi, sinkronisasi parsial, retry, gangguan di tengah sinkronisasi, retensi lokal, dan konflik perubahan?

### RQ4: Kinerja API dan pembatasan akses

Bagaimana kinerja API pada beban yang representatif untuk setiap jenis workload, dan seberapa konsisten API menegakkan autentikasi serta pembatasan akses berdasarkan stasiun?

## 4. Sistem yang Diuji

Sistem yang diuji dipandang sebagai rangkaian dari pembentukan data sampai penyajiannya di aplikasi. Pengamatan harus dapat menghubungkan satu pembacaan atau satu operasi dengan bukti di setiap lapisan.

| Komponen | Peran dalam pengujian | Pengamatan utama |
|---|---|---|
| ESP32 dan MicroSD | Membentuk pembacaan, menyimpan data saat terputus, serta menyediakan sumber data untuk backfill | Manifest independen berisi `deviceId`, `unixTime`, dan `payloadHash`; kejadian reboot, disconnect, reconnect, dan backfill |
| Mosquitto, MQTT QoS 1, dan `mqtt-ingest` | Menerima dan meneruskan telemetri melalui jalur MQTT | Waktu publish dan PUBACK, pengiriman ulang, log broker, log ingest, serta hasil persistensi |
| HTTP `POST /api/readings` | Menerima telemetri melalui jalur HTTP | Waktu permintaan dan respons, ukuran header dan payload, status respons, serta hasil persistensi |
| `ingestTelemetry` | Jalur pemrosesan bersama menuju basis data | Waktu penerimaan, validasi, pemanggilan persistensi, commit, serta penanganan duplikat |
| PostgreSQL | Penyimpanan server dan sumber pembanding terhadap manifest perangkat | Jumlah baris unik, isi baris, hasil query, commit terakhir, serta constraint `(deviceId, unixTime)` |
| API mobile HTTPS `/api/mobile/v1/*` | Login, refresh, manifest, pull, resolve alert, dan sinkronisasi mobile | Respons, cursor, ukuran respons, status autentikasi dan otorisasi, serta waktu pemrosesan |
| Aplikasi React Native Expo Android | Menyediakan dashboard, monitoring, alerts, dan Sync Center secara offline-first | Waktu UI-ready, tampilan data lokal, status autentikasi, status sinkronisasi, dan rekaman layar bila berguna |
| `expo-sqlite` | Penyimpanan lokal dan sumber tampilan saat offline | Snapshot tabel, jumlah baris, batas retensi, isi cache, dan hasil akhir konflik |
| Expo SecureStore | Penyimpanan token | Keterbacaan token setelah restart, perilaku token kedaluwarsa, serta penghapusan saat logout |
| Outbox dan Sync Center | Mengantrekan resolve alert serta menampilkan status retry dan konflik | `clientItemId`, payload mutasi, status `pending`, `retrying`, `synced` atau `done`, dan `conflict` |
| Admin Web | Menghasilkan perubahan lebih dahulu untuk skenario konflik | Waktu resolusi, nilai resolusi server, dan jejak audit |
| API `POST /api/readings` | Ingest berbasis `X-API-Key`, terpisah dari `mobileAuth` | Respons API key, ingest konkuren, dan pencegahan baris ganda |

Versi aplikasi, firmware, broker, API, Prisma 7.7, skema basis data, serta konfigurasi lain harus dicatat sebagai bagian dari identitas run. Pengujian tidak boleh mencampur hasil dari versi atau konfigurasi yang berbeda tanpa memperlakukannya sebagai kondisi eksperimen tersendiri.

## 5. Variabel Penelitian

### 5.1 Variabel independen

Variabel independen adalah kondisi yang sengaja diubah oleh peneliti:

- protokol MQTT atau HTTP;
- kondisi jaringan normal atau terganggu, dengan bandwidth, RTT, jitter, dan packet loss yang ditetapkan secara numerik;
- koneksi cold atau warm/persistent;
- lama pemutusan koneksi dan jenis gangguan selama backfill;
- kondisi fresh-install, cache terisi, aplikasi cold start atau warm start;
- status online, offline, airplane mode, atau jaringan tidak stabil;
- sinkronisasi penuh atau delta, berhasil, gagal, terputus, atau dilanjutkan;
- kondisi data pada batas retensi dan kondisi cursor;
- token valid, tidak ada, tidak valid, atau kedaluwarsa;
- konflik dengan `clientItemId` yang sama atau berbeda;
- endpoint, page size, jumlah konkurensi, dan lama beban API;
- identitas pengguna, keanggotaan stasiun, peran, dan parameter stasiun yang diminta.

### 5.2 Variabel kontrol

Variabel kontrol dijaga tetap atau dicatat secara eksplisit jika tidak dapat disamakan:

- payload logis, perangkat, server, versi firmware, versi aplikasi, dan jalur `ingestTelemetry`;
- dataset awal, aturan seeding, jumlah perangkat, serta interval sampling;
- konfigurasi PostgreSQL, skema, indeks, dan keadaan awal basis data;
- perlakuan TLS, atau perbedaan TLS yang didokumentasikan sebagai sumber confounding;
- lama run, aturan warm-up, page size, serta konfigurasi retry dan backoff;
- lokasi dan cara pengukuran latensi;
- metode clock synchronization dan offset jam;
- prosedur pembersihan atau pemulihan state antar-run;
- perangkat mobile, build aplikasi, dan kondisi awal SQLite;
- aturan perlakuan alert untuk data backfill dan data live.

### 5.3 Variabel dependen

Variabel dependen yang diukur meliputi:

- transport RTT, latensi transport, latensi sampai commit PostgreSQL, dan waktu pemrosesan server;
- ukuran header, payload, byte on-wire, serta penggunaan kuota;
- PDR, Data Loss Rate, dan Data Recovery Rate;
- kelengkapan, integritas hash, duplikasi pengiriman, dan duplikasi persistensi;
- waktu sinkronisasi awal, waktu UI-ready, waktu muat UI offline, dan akurasi data lokal;
- jumlah baris respons, jumlah byte transfer, keberhasilan delta sync, dan ketepatan pruning;
- keberhasilan menampilkan histori, ketiadaan crash atau blank screen, dan persistensi token;
- perubahan status outbox, jumlah permintaan retry, efek alert dan audit, serta state akhir server-wins;
- average response time, median, P95, P99, throughput RPS, error rate, timeout, status 4xx, dan status 5xx;
- penggunaan CPU, RAM, dan koneksi basis data selama pengujian API.

## 6. Lingkungan dan Reprodusibilitas Eksperimen

### 6.1 Konfigurasi yang harus dibekukan

Sebelum run utama, peneliti membekukan konfigurasi berikut dan menyimpan salinannya bersama hasil:

- versi firmware ESP32, aplikasi mobile, broker, API, skema PostgreSQL, Prisma 7.7, dan dependensi yang memengaruhi pengujian;
- konfigurasi MQTT QoS 1, `mqtt-ingest`, HTTP, `ingestTelemetry`, TLS, retry, backoff, cursor, retensi, dan outbox;
- model beban, page size, aturan autentikasi, serta pemetaan pengguna ke stasiun;
- konfigurasi perangkat dan server aktual tanpa mengganti catatan tersebut dengan asumsi;
- konfigurasi dataset, seed, waktu referensi retensi, dan prosedur reset state.

Nilai konkret yang belum tersedia ditandai **Ditetapkan sebelum pengujian**. Nilai tidak boleh dipilih setelah melihat hasil untuk memperoleh kesimpulan tertentu.

### 6.2 Profil jaringan

Setiap profil jaringan harus mempunyai nilai numerik dan diterapkan dengan cara yang sama pada protokol pembanding. Sekadar menggunakan label seperti "normal" atau "buruk" tidak cukup untuk reproduksi.

| Profil | Bandwidth | RTT | Jitter | Packet loss | Gangguan tambahan |
|---|---|---|---|---|---|
| Normal | Ditetapkan sebelum pengujian | Ditetapkan sebelum pengujian | Ditetapkan sebelum pengujian | Ditetapkan sebelum pengujian | Ditetapkan sebelum pengujian |
| Terganggu | Ditetapkan sebelum pengujian | Ditetapkan sebelum pengujian | Ditetapkan sebelum pengujian | Ditetapkan sebelum pengujian | Ditetapkan sebelum pengujian |
| Tidak stabil untuk retry | Ditetapkan sebelum pengujian | Ditetapkan sebelum pengujian | Ditetapkan sebelum pengujian | Ditetapkan sebelum pengujian | Pola putus-sambung Ditetapkan sebelum pengujian |

Durasi run dan warm-up bersifat tetap untuk pasangan perbandingan. Nilainya **Ditetapkan sebelum pengujian**. Urutan protokol diacak untuk mengurangi bias urutan, sedangkan seed atau urutan aktual disimpan dalam metadata run.

### 6.3 Sinkronisasi jam

Clock synchronization antara perangkat, server, dan alat pengukur harus dilakukan sebelum timestamp dari titik berbeda dikurangkan. Metode sinkronisasi, waktu sinkronisasi terakhir, dan offset atau ketidakpastiannya dicatat. Nilai batas ketidakpastian yang dapat diterima **Ditetapkan sebelum pengujian**.

Jika sinkronisasi jam tidak memadai, peneliti tidak boleh membentuk durasi end-to-end dari timestamp perangkat dan server seolah-olah keduanya berada pada satu sumbu waktu. Sebagai gantinya:

1. latensi transport perangkat diukur dari pengiriman sampai PUBACK atau respons HTTP pada perangkat;
2. waktu pemrosesan server diukur dari penerimaan ingest sampai commit PostgreSQL menggunakan timestamp server;
3. kedua bagian dilaporkan secara terpisah dan keterbatasannya dinyatakan.

### 6.4 Instrumentasi

Instrumentasi minimal meliputi:

- pencatat manifest independen pada ESP32/MicroSD;
- packet capture untuk byte on-wire dan kejadian pengiriman ulang;
- timestamp pada broker, server, `mqtt-ingest`, `ingestTelemetry`, dan PostgreSQL;
- pencatat request dan respons API tanpa membocorkan token ke artefak;
- snapshot SQLite dan query pembanding;
- log aplikasi, jaringan, Sync Center, dan outbox;
- pencatat resource server dan koneksi basis data;
- rekaman layar bila membantu membuktikan UI-ready, blank screen, atau perubahan status.

Sebelum run utama, setiap sumber data diuji dengan beban kecil untuk memastikan timestamp, run ID, dan kunci pembacaan dapat digabungkan tanpa mengubah perilaku yang diukur secara berarti.

## 7. Ground Truth, Definisi Operasional, dan Rumus Metrik

### 7.1 Ground truth independen

Ground truth tidak boleh hanya berasal dari log komponen yang sedang dinilai. Sumber berikut digunakan sebagai pembanding:

1. **Manifest ESP32/MicroSD.** Setiap pembacaan yang diharapkan dikirim mempunyai entri independen berisi `deviceId`, `unixTime`, dan `payloadHash`. Manifest dibandingkan dengan isi PostgreSQL untuk menentukan kelengkapan dan integritas.
2. **Packet capture.** Capture pada titik pengamatan yang ditetapkan menjadi dasar byte on-wire, retransmisi, dan pemeriksaan aktivitas jaringan. Ukuran capture dibedakan dari ukuran payload aplikasi.
3. **Dataset seed dan manifest dataset.** Untuk pengujian mobile, dataset acuan beserta expected rows, agregat harian, batas retensi, alert, dan cursor disimpan sebelum run.
4. **Log aplikasi, jaringan, dan SQL.** Ketiganya menjadi dasar untuk memeriksa sumber tampilan mobile, request yang benar-benar terjadi, status outbox, dan isi SQLite.
5. **Snapshot PostgreSQL.** Count, query baris unik, dan isi kolom dibandingkan dengan manifest perangkat atau dataset seed, bukan hanya dengan respons API.

Kunci keunikan pembacaan adalah **`(deviceId, unixTime)`**, bukan `unixTime` global. Dua perangkat boleh memiliki `unixTime` yang sama tanpa dianggap duplikat.

### 7.2 Definisi duplikasi

- **Duplicate delivery** adalah pembacaan dengan kunci yang sama yang dikirim atau diterima lebih dari sekali, misalnya akibat QoS 1, retry HTTP, atau backfill yang diulang.
- **Duplicate persistence** adalah lebih dari satu baris tersimpan untuk kunci `(deviceId, unixTime)` yang sama ketika secara logis baris tersebut harus unik.

Duplicate delivery dan duplicate persistence dihitung serta dilaporkan terpisah. Pengiriman ulang tidak otomatis berarti basis data mengandung baris ganda. Tidak adanya baris ganda juga tidak boleh digunakan untuk menyembunyikan adanya duplicate delivery.

### 7.3 Packet Delivery Ratio

PDR dihitung per run menggunakan pembacaan unik, bukan jumlah paket atau jumlah percobaan pengiriman:

**PDR = (jumlah unique readings yang tersimpan / jumlah unique readings yang dikirim) x 100%**

Pembilang diperoleh dari irisan kunci manifest yang dikirim dengan kunci yang tersimpan di PostgreSQL. Penyebut berasal dari manifest pengiriman. Duplicate delivery hanya dihitung sekali untuk kunci yang sama.

### 7.4 Data Loss Rate

Untuk satu perangkat atau kumpulan perangkat yang dinyatakan dengan jelas:

**Data Loss Rate = ((expected unique readings - persisted unique readings) / expected unique readings) x 100%**

`Expected unique readings` berasal dari manifest ESP32/MicroSD. `Persisted unique readings` adalah kunci expected yang ditemukan dengan isi yang valid di PostgreSQL setelah batas akhir pengamatan yang ditetapkan. Target A2 adalah **0%**, dan target tersebut belum merupakan hasil.

Data dengan hash yang tidak sesuai tidak dihitung sebagai pemulihan yang valid. Data tersebut dilaporkan sebagai kegagalan integritas, bukan disamarkan sebagai keberhasilan persistensi.

### 7.5 Data Recovery Rate

**Data Recovery Rate = jumlah unique backfill readings yang tersimpan dengan valid / durasi sampai final backfill commit**

Satuan yang digunakan adalah records/second. Secara operasional:

**Data Recovery Rate = N_backfill_unique_valid / (t_final_backfill_commit - t_backfill_start)**

Titik `t_backfill_start`, yaitu reconnect atau dimulainya proses backfill setelah reconnect, harus dipilih dan dibekukan sebelum pengujian. `t_final_backfill_commit` adalah commit untuk pembacaan backfill terakhir yang diharapkan, bukan saat layar selesai diperbarui. Run yang berhenti sebelum final commit tetap disimpan dan dilaporkan sebagai tidak selesai, bukan dihapus dari data.

### 7.6 Latensi transport dan persistensi

- **Latensi transport** adalah waktu dari pengiriman publish atau request sampai PUBACK atau respons HTTP diterima.
- **Latensi sampai persistensi** adalah waktu dari titik awal yang sama sampai commit PostgreSQL, dan hanya dihitung sebagai durasi lintas perangkat jika clock synchronization memadai.
- **Waktu pemrosesan server** adalah waktu dari penerimaan oleh ingest sampai commit PostgreSQL pada jam server.

Transport RTT, waktu pemrosesan server, dan latensi sampai persistensi tidak boleh digabung menjadi satu angka tanpa label. ACK atau respons sukses juga tidak boleh dianggap sebagai bukti commit tanpa pemeriksaan log dan basis data.

### 7.7 Overhead dan penggunaan kuota

Untuk setiap run dicatat:

- byte payload aplikasi;
- byte header protokol dan HTTP yang dapat diidentifikasi;
- total byte on-wire dari packet capture;
- overhead byte, yaitu total byte on-wire dikurangi payload aplikasi pada titik pengamatan yang sama;
- total penggunaan kuota berdasarkan byte on-wire, termasuk pengiriman ulang dan lalu lintas koneksi yang termasuk dalam ruang lingkup run.

Batas kategori byte dan layer pengamatan ditetapkan sebelum pengujian agar perbandingan MQTT dan HTTP tidak mencampur layer yang berbeda.

### 7.8 Waktu sinkronisasi awal dan waktu muat UI

Sinkronisasi awal mempunyai dua ukuran yang dilaporkan terpisah:

- **Initial sync data time = t_last_committed_page - t_sync_trigger**, yaitu dari trigger sampai halaman terakhir ter-commit secara lokal.
- **Initial sync UI-ready time = t_UI_ready - t_sync_trigger**, yaitu dari trigger sampai data siap ditampilkan dan state UI-ready tercapai.

Dengan demikian, commit halaman terakhir dan kesiapan UI tidak dianggap sebagai kejadian yang sama.

**Offline UI load time = t_first_rendered_data - t_cold_start**, yaitu dari cold start sampai data pertama benar-benar dirender. Cold start dan warm UI measurement dipisahkan. Keberhasilan ditentukan oleh event render dan bukti sumber data, bukan dengan fixed sleep.

### 7.9 Akurasi data lokal dan delta sync

Akurasi raw dan agregat lokal diukur dengan membandingkan setiap baris SQLite terhadap expected dataset. Nilai agregat harian, jumlah baris, identitas hari, dan cakupan data dibandingkan secara terpisah.

Pengurangan payload delta sync dilaporkan menggunakan:

- jumlah byte yang ditransfer pada full sync dan delta sync untuk dataset identik;
- jumlah baris respons pada full sync dan delta sync;
- selisih serta rasio keduanya jika rasio ditetapkan sebagai metrik analisis sebelum run.

Pengurangan byte atau baris hanya dinilai bersama kebenaran hasil. Respons yang lebih kecil tetapi kehilangan data tidak dianggap berhasil.

## 8. Desain Eksperimen, Repetisi, dan Pelaporan Statistik

### 8.1 Unit eksperimen

Satu **run** adalah satu pelaksanaan lengkap dari suatu kombinasi kondisi dengan keadaan awal yang telah ditetapkan. Run adalah unit eksperimen untuk analisis utama. Semua paket atau pembacaan dalam satu run tidak boleh diperlakukan sebagai observasi yang sepenuhnya independen karena mereka berbagi koneksi, perangkat, dataset, dan gangguan yang sama.

Setiap run memiliki run ID yang tidak berubah, konfigurasi, waktu mulai dan selesai, kondisi awal, serta tautan ke seluruh artefak. Perubahan konfigurasi menghasilkan kondisi atau run baru, bukan penimpaan metadata run lama.

### 8.2 Repetisi

Sebanyak **30 run per kombinasi** dapat digunakan sebagai titik awal praktis. Angka tersebut bukan jumlah sampel yang otomatis wajib atau otomatis memadai. Jumlah akhir ditentukan dengan mempertimbangkan variabilitas pilot, presisi estimasi, biaya eksperimen, dan analisis yang direncanakan, lalu **Ditetapkan sebelum pengujian**.

Dataset dan konfigurasi run harus tetap untuk perbandingan yang setara. Jika dataset sengaja divariasikan, variasi tersebut menjadi variabel independen dan dilaporkan sebagai kombinasi tersendiri.

### 8.3 Statistik yang dilaporkan

- Latensi dan waktu proses dilaporkan menggunakan median, P95, dan distribusi per run.
- Untuk B5, average response time tetap dilaporkan sesuai rencana awal, disertai median, P95, dan P99.
- Throughput, error rate, PDR, Data Loss Rate, dan Data Recovery Rate dilaporkan per run beserta sebarannya, bukan hanya satu angka gabungan.
- Confidence interval dilaporkan jika memungkinkan. Metode dan tingkat kepercayaannya **Ditetapkan sebelum pengujian**.
- Jumlah run valid, run tidak valid, run tidak selesai, timeout, dan kegagalan instrumentasi dilaporkan secara eksplisit.

P95 atau P99 tidak boleh digunakan untuk menyembunyikan kegagalan pada run tertentu. Distribusi dan kejadian ekstrem tetap disertakan ketika relevan terhadap keandalan.

### 8.4 Aturan penghentian dan validitas

Aturan penghentian run, batas waktu menunggu kondisi terminal, kriteria run tidak valid, dan aturan pengulangan harus ditulis sebelum melihat hasil utama. Run hanya dinyatakan tidak valid berdasarkan kriteria instrumentasi atau pelaksanaan yang telah ditetapkan, bukan karena hasilnya tidak sesuai harapan.

Hasil negatif, kegagalan sinkronisasi, kehilangan data, konflik yang tidak selesai, dan kinerja buruk tetap disimpan dan dilaporkan. Pengulangan run setelah kegagalan tidak menggantikan catatan kegagalan sebelumnya.

Pengamatan asynchronous mengikuti event atau state change yang relevan dengan batas waktu yang telah ditetapkan. Fixed sleep tidak digunakan sebagai bukti bahwa commit, sinkronisasi, retry, atau render telah selesai. Durasi outage pada A2 adalah kondisi eksperimen yang dikendalikan, sedangkan keberhasilannya tetap ditentukan dari event dan ground truth.

## 9. Skenario Pengujian

## 9.1 A1: Perbandingan MQTT QoS 1 dan HTTP pada Kondisi Jaringan Terkendali

**Terkait dengan:** RQ1.

### Tujuan

Membandingkan Mosquitto MQTT QoS 1 melalui `mqtt-ingest` dengan HTTP `POST /api/readings` melalui `ingestTelemetry` pada jaringan normal dan terganggu. Perbandingan mencakup transport RTT, waktu sampai persistensi PostgreSQL, overhead, penggunaan kuota, dan PDR.

### Desain dan kontrol

1. Payload logis, perangkat, server, dataset, dan jalur `ingestTelemetry` dibuat identik untuk kedua protokol.
2. Koneksi cold dan warm/persistent dipisahkan menjadi kondisi eksperimen. Koneksi persistent tidak boleh dicampur dengan run yang membuat koneksi baru.
3. Aturan warm-up dan lama run dibuat tetap. Nilainya **Ditetapkan sebelum pengujian**.
4. Bandwidth, RTT, jitter, dan packet loss untuk setiap profil ditetapkan secara numerik sebelum run.
5. Urutan MQTT dan HTTP diacak dalam pasangan atau blok run yang telah direncanakan. Urutan aktual disimpan.
6. Perlakuan TLS dibuat sama jika memungkinkan. Jika tidak dapat disamakan, perbedaan protokol keamanan, konfigurasi koneksi, dan overheadnya dicatat secara eksplisit dan diperlakukan sebagai keterbatasan interpretasi.
7. Pengukuran cold connection dan warm/persistent connection dilaporkan terpisah agar biaya pembentukan koneksi tidak tercampur dengan biaya pengiriman steady-state.

### Prosedur

1. Reset state sesuai prosedur dan pastikan dataset serta perangkat berada pada kondisi awal yang sama.
2. Terapkan profil jaringan yang telah ditentukan dan validasi profil tersebut sebelum pengiriman.
3. Jalankan warm-up sesuai aturan, lalu mulai run dengan run ID baru.
4. Kirim pembacaan melalui protokol yang ditentukan oleh urutan acak. Catat manifest pembacaan unik.
5. Tangkap PUBACK atau respons HTTP, packet capture, log broker atau HTTP, log ingest, dan commit PostgreSQL.
6. Ulangi untuk protokol pembanding dengan durasi dan kondisi yang setara.
7. Pisahkan analisis koneksi cold dan warm/persistent, serta jaringan normal dan terganggu.
8. Cocokkan manifest, capture, dan PostgreSQL berdasarkan `(deviceId, unixTime)`.

### Metrik dan ground truth

- Transport RTT dari publish atau request sampai PUBACK atau respons HTTP.
- Waktu sampai persistensi PostgreSQL, jika clock synchronization memadai.
- Waktu pemrosesan server secara terpisah jika timestamp perangkat dan server tidak dapat dibandingkan secara valid.
- Header bytes, payload bytes, on-wire bytes, overhead, dan penggunaan kuota.
- PDR berdasarkan unique readings persisted dan unique readings sent.
- Duplicate delivery dan duplicate persistence sebagai metrik terpisah.
- Ground truth berasal dari manifest perangkat, packet capture, log broker/server/ingest, serta query PostgreSQL.

### Prinsip lulus dan interpretasi

Kriteria perbandingan dan batas kinerja yang dapat diterima **Ditetapkan sebelum pengujian**. PDR dihitung dari data unik yang benar-benar tersimpan, bukan hanya dari ACK. Perbandingan tidak menyatakan satu protokol unggul pada semua kondisi. Perbedaan TLS atau koneksi yang tidak dapat dikontrol harus menyertai kesimpulan dan tidak boleh diabaikan.

## 9.2 A2: Penyimpanan MicroSD, Backfill, dan Pemulihan Setelah Gangguan

**Terkait dengan:** RQ2.

### Tujuan

Menguji perilaku ESP32 ketika koneksi sengaja diputus sehingga data tersimpan di MicroSD, kemudian dihubungkan kembali untuk backfill melalui `ingestTelemetry`. Pengujian mengukur Data Loss Rate dengan target 0%, Data Recovery Rate dalam records/second, integritas, dan tidak adanya baris ganda setelah backfill.

### Variasi gangguan

Pada interval sampling 5 menit, pemutusan selama 1 jam hanya menghasilkan 12 records per device dan pemutusan selama 6 jam menghasilkan 72 records per device. Kedua durasi tersebut dipertahankan, tetapi tidak cukup untuk mewakili backlog besar. Oleh karena itu ditambahkan durasi 24 jam atau lebih lama.

| Kondisi | Data yang diharapkan pada 5 menit/sample | Tujuan |
|---|---|---|
| Disconnect 1 jam | 12 records per device | Baseline backfill singkat |
| Disconnect 6 jam | 72 records per device | Backfill menengah |
| Disconnect 24 jam | 288 records per device | Backlog yang lebih besar |
| Lebih dari 24 jam, jika dilakukan | Durasi dan jumlah expected Ditetapkan sebelum pengujian | Stress backlog sesuai kemampuan perangkat |
| Reboot di tengah backfill | Mengikuti manifest kondisi dasar | Melanjutkan pemulihan setelah restart |
| Outage kedua selama recovery | Mengikuti manifest kondisi dasar | Menilai resume dan pengulangan backfill |
| Live traffic selama backlog draining | Backlog dan live readings diberi label terpisah | Menilai interaksi backfill dengan data baru, jika didukung |

Jika live traffic selama backlog draining belum didukung, kondisi tersebut dicatat sebagai keterbatasan implementasi dan tidak direkayasa seolah-olah telah diuji.

### Prosedur

1. Sinkronkan jam atau catat keterbatasannya, lalu siapkan manifest independen dengan `deviceId`, `unixTime`, dan `payloadHash`.
2. Mulai kondisi awal yang bersih dan pastikan penyimpanan server dapat dibandingkan dengan manifest.
3. Putuskan koneksi selama durasi yang dipilih dan biarkan perangkat menyimpan data ke MicroSD.
4. Hubungkan kembali perangkat dan catat waktu reconnect, start backfill, setiap commit, serta final backfill commit.
5. Untuk kondisi tambahan, lakukan reboot di tengah backfill atau terapkan outage kedua selama recovery. Catat posisi backlog saat gangguan terjadi.
6. Jika didukung, kirim live traffic ketika backlog sedang dikuras dan pisahkan identitas data live dari data lama.
7. Setelah kondisi terminal tercapai, bandingkan manifest dengan PostgreSQL berdasarkan `(deviceId, unixTime)` dan `payloadHash`.
8. Hitung pengiriman duplikat dari log pengiriman atau ingest, lalu hitung baris ganda dari query PostgreSQL secara terpisah.

### Metrik dan ground truth

- Data Loss Rate dengan target 0% terhadap expected unique readings.
- Data Recovery Rate dalam records/second sampai final backfill commit.
- Jumlah dan daftar kunci yang hilang, hash mismatch, serta data yang tidak selesai dipulihkan.
- Duplicate delivery dan duplicate persistence secara terpisah.
- Tidak ada duplicate timestamps dalam arti tidak ada baris ganda untuk `(deviceId, unixTime)` yang sama; timestamp yang sama pada perangkat berbeda bukan duplikat.
- Waktu recovery pada reboot, outage kedua, dan live traffic dibandingkan dengan kondisi dasar tanpa mencampur jenis run.
- Ground truth berasal dari manifest ESP32/MicroSD, log perangkat, log ingest, timestamp commit, dan snapshot PostgreSQL.

### Perlakuan alert terhadap backfill

Data lama yang masuk kembali tidak boleh memicu interpretasi yang sama dengan data live tanpa penjelasan. Sebelum pengujian, peneliti menetapkan apakah backfill diproses, ditandai, atau dikecualikan dari pembentukan alert. Perlakuan tersebut **Ditetapkan sebelum pengujian** dan dicatat pada setiap run.

Pelaporan harus membedakan data backfill dan data live sehingga alert-side effects tidak membuat pembacaan lama tampak sebagai kejadian baru atau memengaruhi interpretasi kelengkapan backfill. Setiap alert yang tetap terbentuk dicatat sebagai efek samping dan dianalisis terpisah dari metrik recovery.

### Prinsip lulus dan interpretasi

Lulus pada aspek kehilangan data berarti target Data Loss Rate 0% tercapai terhadap manifest, disertai integritas payload dan tidak ada duplicate persistence. Target tersebut tidak diasumsikan tercapai sebelum pengujian. Run yang tidak mencapai final commit tidak dihitung sebagai pemulihan penuh. Duplicate delivery dilaporkan meskipun tidak menghasilkan baris ganda.

## 9.3 B1: Initial Sync dan Ketersediaan UI Offline

**Terkait dengan:** RQ3.

### Tujuan

Menguji fresh-install yang melakukan initial sync ke server melalui LAN, lalu memastikan dashboard, monitoring, dan alerts dapat dibuka langsung dari SQLite tanpa fetch ketika offline. Pengujian mengukur initial sync time, akurasi data mentah dan agregat lokal, serta waktu muat UI.

### Dataset dan batas retensi

Dataset seed dibuat tetap dan disimpan bersama expected rows serta expected aggregates. Dataset memuat kasus batas berikut secara eksplisit:

- data tepat pada hari ke-30;
- data tepat pada hari ke-31;
- data tepat pada hari ke-90;
- data lebih tua dari 90 hari;
- data mentah dalam rentang 30 hari;
- agregat harian untuk hari ke-31 sampai ke-90;
- kasus raw pada hari ke-31 sampai ke-90 yang harus digantikan atau telah tercakup oleh agregat;
- agregat lebih tua dari 90 hari untuk pengujian pruning sesuai aturan keberhasilan sinkronisasi pada B3.

Waktu referensi umur data, zona waktu, dan definisi batas hari dibekukan sebelum seeding agar hasil pada hari ke-30, 31, 90, dan lebih dari 90 tidak berubah selama run.

### Prosedur

1. Seed server dengan dataset tetap dan simpan expected dataset.
2. Lakukan fresh-install aplikasi dan pastikan SQLite lokal berada pada keadaan awal yang ditentukan.
3. Jalankan initial sync melalui LAN. Catat trigger, setiap committed page, last committed page, dan UI-ready.
4. Bandingkan data mentah dan agregat harian SQLite dengan expected dataset.
5. Ulangi initial sync dengan interupsi di tengah proses, lalu lanjutkan sinkronisasi. Catat committed page terakhir sebelum interupsi dan titik resume.
6. Pisahkan pengukuran total waktu dari trigger awal dan waktu proses setelah resume agar keduanya tidak disalahartikan.
7. Setelah sinkronisasi berhasil, aktifkan kondisi offline dan navigasikan dashboard, monitoring, serta alerts.
8. Lakukan cold start dan warm UI measurement secara terpisah.
9. Verifikasi melalui log jaringan dan packet capture bahwa tidak ada request server ketika data offline ditampilkan.
10. Cocokkan data yang dirender dengan isi SQLite, bukan hanya dengan tangkapan layar.

### Metrik dan ground truth

- Initial sync data time dari trigger sampai last committed page.
- Initial sync UI-ready time dari trigger sampai state UI-ready.
- Offline UI load time dari cold start sampai first rendered data.
- Waktu muat dashboard, monitoring, dan alerts pada cold dan warm UI secara terpisah.
- Akurasi raw 30 hari dan agregat harian hari ke-31 sampai ke-90 terhadap expected dataset.
- Keberhasilan resume setelah initial sync terputus, termasuk tidak adanya kehilangan atau baris ganda yang disebabkan oleh resume.
- Keberhasilan menampilkan histori tanpa crash atau blank screen.
- Jumlah request server saat offline, dengan prinsip zero server request saat data ditampilkan dari SQLite.
- Ground truth berasal dari dataset seed, expected aggregates, snapshot SQLite, log jaringan, packet capture, log UI, dan rekaman layar bila berguna.

### Prinsip lulus dan interpretasi

UI tidak dianggap offline-first hanya karena layar terbuka. Data harus sesuai dengan SQLite dan expected dataset, serta tidak ada fetch server ketika offline. Kriteria waktu maksimum untuk initial sync dan UI load **Ditetapkan sebelum pengujian**. Kegagalan akurasi, resume, atau sumber data lokal tetap merupakan kegagalan meskipun waktu muatnya cepat.

## 9.4 B2: Persistensi Sesi, Restart Offline, dan Batas Keamanan Token

**Terkait dengan:** RQ3 dan RQ4.

### Tujuan

Menguji ketersediaan aplikasi pada airplane mode, navigasi dashboard, monitoring, dan alerts melalui Expo Router, serta force close dan reopen saat offline. Pengujian memeriksa tampilan histori tanpa crash atau blank screen dan persistensi token di Expo SecureStore.

### Prosedur

1. Siapkan cache lokal yang valid dan sesi dengan token valid.
2. Aktifkan airplane mode, lalu navigasikan dashboard, monitoring, dan alerts melalui Expo Router.
3. Force close aplikasi dan buka kembali dalam kondisi offline.
4. Catat apakah data historis tampil dengan benar, apakah terjadi crash atau blank screen, serta berapa lama data pertama dirender.
5. Periksa token dapat dibaca kembali dari SecureStore setelah restart.
6. Periksa token tidak tersimpan pada SQLite biasa, AsyncStorage, atau log aplikasi dan log jaringan yang menjadi artefak pengujian.
7. Ulangi kondisi dengan token valid dan token kedaluwarsa.
8. Pada token kedaluwarsa, pastikan sync ditahan atau ditolak sesuai kontrak autentikasi, sedangkan cached viewing tetap tersedia.
9. Uji logout, termasuk penghapusan token, ketidakmampuan melakukan sync berikutnya tanpa autentikasi baru, dan perilaku cache sesuai kontrak yang telah dibekukan.
10. Verifikasi bahwa percobaan sinkronisasi dengan token tidak valid atau kedaluwarsa tidak mengubah data server.

### Metrik dan ground truth

- Keberhasilan menampilkan data historis pada setiap halaman tanpa crash atau blank screen.
- Keberhasilan cold start offline dan first rendered data.
- Keterbacaan token dari SecureStore setelah restart.
- Ada atau tidaknya token pada SQLite biasa, AsyncStorage, dan log.
- Perilaku token valid, token kedaluwarsa, token tidak valid, dan logout.
- Status sync setelah kedaluwarsa serta tetap tersedianya cached viewing.
- Ground truth berasal dari snapshot SQLite, pemeriksaan SecureStore, pemeriksaan AsyncStorage, log aplikasi dan jaringan, respons API, serta rekaman layar bila berguna.

### Prinsip lulus dan batas interpretasi

Token yang masih dapat dibaca setelah restart hanya membuktikan **persistensi**, bukan keamanan token secara menyeluruh. Penilaian keamanan dibatasi pada penyimpanan token yang diuji, ketidakhadiran token di penyimpanan biasa dan log, perilaku kedaluwarsa, logout, serta penolakan sinkronisasi yang tidak sah.

Ancaman dari rooted device atau compromised OS berada di luar ruang lingkup kecuali diuji secara khusus. Tidak ada kesimpulan bahwa aplikasi aman terhadap seluruh ancaman hanya berdasarkan penggunaan SecureStore.

## 9.5 B3: Delta Sync, Cursor, Resume, dan Retensi Lokal

**Terkait dengan:** RQ3.

### Tujuan

Menguji penambahan data server dan trigger sync, membandingkan full sync dengan delta sync pada dataset identik, serta memeriksa bahwa data di luar retensi hanya dipangkas setelah sinkronisasi berhasil. Pengujian mengukur pengurangan rows dan payload dari cursor readings `(createdAt, id)` dan cursor alerts `(updatedAt, id)`.

### Kondisi dataset

Dataset tetap memuat:

- data baru yang berada setelah cursor;
- late backdated readings yang waktu datanya lebih tua daripada posisi cursor;
- beberapa readings dengan `createdAt` yang sama untuk menguji tie-breaker `id`;
- beberapa alerts dengan `updatedAt` yang sama untuk menguji tie-breaker `id`;
- update terhadap alert lama;
- raw pada hari ke-31 sampai ke-90 yang digantikan atau tercakup oleh agregat harian;
- agregat lebih tua dari 90 hari;
- active alerts lebih tua dari 90 hari yang harus dipertahankan;
- resolved alerts lebih tua dari 90 hari yang hanya boleh dipangkas setelah sinkronisasi berhasil;
- item outbox berumur lama yang tidak boleh terkena age-based pruning.

Perilaku yang diharapkan untuk late backdated readings harus ditetapkan dari kontrak sinkronisasi sebelum run. Pengujian harus menunjukkan apakah data tersebut disinkronkan, direkonsiliasi, atau secara eksplisit berada di luar dukungan cursor. Perilaku tersebut tidak boleh diasumsikan setelah melihat hasil.

### Prosedur

1. Seed server dan SQLite pada keadaan awal yang identik untuk pasangan full sync dan delta sync.
2. Catat posisi cursor readings `(createdAt, id)` dan cursor alerts `(updatedAt, id)`.
3. Jalankan full sync dan catat transferred bytes, response rows, isi SQLite, serta cursor akhir.
4. Reset ke dataset awal yang identik, tambahkan perubahan server yang telah ditentukan, lalu jalankan delta sync dengan cursor yang sama.
5. Bandingkan hasil akhir full dan delta, bukan hanya ukuran responsnya.
6. Uji late backdated readings, timestamp cursor yang identik, dan update alert lama.
7. Putuskan sinkronisasi di antara page atau sebelum commit lokal, kemudian lanjutkan. Periksa cursor, committed page, dan kemungkinan pengulangan data.
8. Uji kegagalan pada setiap kategori: pull readings, pull alerts, pembentukan atau penarikan agregat, commit lokal, serta tahap sebelum pruning.
9. Pada setiap kegagalan, periksa bahwa pruning belum dilakukan dan item outbox tetap tersedia.
10. Setelah sinkronisasi berhasil, periksa kembali raw, agregat, active alerts, resolved alerts, cursor, dan outbox.

### Metrik dan ground truth

- Transferred bytes dan response rows untuk full sync serta delta sync pada dataset identik.
- Pengurangan rows dan payload disertai kebenaran state akhir.
- Posisi serta kemajuan cursor `(createdAt, id)` dan `(updatedAt, id)`.
- Kelengkapan late backdated readings sesuai kontrak, penanganan timestamp yang sama, dan update alert lama.
- Keberhasilan interrupted sync dan resume tanpa kehilangan atau duplikasi persistensi.
- Jumlah baris sebelum dan sesudah kegagalan atau keberhasilan untuk setiap kategori retensi.
- Raw hari ke-31 sampai ke-90 yang digantikan atau tercakup oleh agregat.
- Pruning agregat lebih tua dari 90 hari hanya setelah keberhasilan.
- Active alerts lebih tua dari 90 hari tetap ada.
- Resolved alerts lebih tua dari 90 hari hanya dipangkas setelah keberhasilan.
- Outbox tidak pernah dipangkas karena umur.
- Ground truth berasal dari dataset seed, expected rows, expected aggregates, request dan response logs, cursor, snapshot SQLite sebelum dan sesudah run, serta log outbox.

### Prinsip lulus dan interpretasi

Delta sync dianggap berhasil hanya jika mengurangi transfer tanpa mengubah kelengkapan state yang diwajibkan. Pruning hanya sah setelah sinkronisasi kategori terkait berhasil. Kegagalan pada salah satu kategori tidak boleh memicu pruning berdasarkan asumsi bahwa kategori lain telah berhasil.

Nilai minimum pengurangan bytes atau rows yang dianggap memadai **Ditetapkan sebelum pengujian**. Tidak ada target efisiensi yang dapat menjustifikasi kehilangan data atau terpangkasnya active alert dan outbox.

## 9.6 B4: Outbox Resolve Alert, Idempotensi, Retry, dan Konflik Server-Wins

**Terkait dengan:** RQ3.

### Tujuan

Menguji resolve alert secara offline ke dalam outbox dengan UUID `clientItemId`, retry dan backoff pada jaringan tidak stabil, pengulangan permintaan dengan `clientItemId` yang sama, serta kondisi ketika Admin Web telah menyelesaikan alert sebelum mobile melakukan sync. Pengujian memeriksa log Sync Center `pending -> retrying -> synced`, tidak adanya efek alert atau audit ganda, dan state akhir SQLite yang mengikuti server-wins.

### Skenario wajib

1. **Resolve offline.** Alert di-resolve saat offline, lalu item outbox dibuat dengan UUID `clientItemId` dan payload resolusi yang dicatat.
2. **Retry dan backoff.** Jaringan tidak stabil menyebabkan percobaan gagal dan retry. Parameter jaringan serta backoff **Ditetapkan sebelum pengujian**.
3. **Pengulangan ID yang sama.** Permintaan yang sama dikirim ulang dengan `clientItemId` yang sama.
4. **Lost response setelah commit.** Ini adalah kasus terpenting. Server berhasil commit, tetapi respons hilang sebelum diterima mobile. Mobile kemudian mengirim retry dengan ID yang sama.
5. **Restart dengan outbox pending.** Aplikasi di-force close dan dibuka kembali ketika outbox masih pending, lalu sinkronisasi dilanjutkan.
6. **Admin Web lebih dahulu.** Admin Web menyelesaikan alert sebelum mobile sync, kemudian mobile mengirim perubahan yang tersimpan.
7. **Konflik ID berbeda.** Operasi dengan `clientItemId` berbeda mengalami konflik dan menerima 409 yang membawa current-server-state.
8. **Retensi outbox lama.** Item outbox lama dipertahankan sampai mencapai perilaku terminal yang sah dan tidak terbuang oleh age-based pruning.

### Prosedur

1. Seed alert dan keadaan SQLite yang diketahui, lalu catat `clientItemId`, payload, dan resolusi awal.
2. Jalankan setiap skenario secara terpisah dengan run ID dan keadaan awal yang jelas.
3. Catat setiap perubahan status Sync Center dan outbox beserta timestamp, percobaan request, respons, serta commit server.
4. Untuk lost response, buktikan urutan commit server, respons yang tidak sampai, dan retry dengan ID yang sama dari log server serta jaringan.
5. Bandingkan payload retry dengan payload awal. Retry dengan ID yang sama tidak boleh mengubah resolution fields.
6. Query alert dan AdminLog setelah setiap percobaan serta setelah state terminal.
7. Untuk konflik ID berbeda, periksa status 409, current-server-state, dan transisi terminal `conflict` atau `done` sesuai kontrak status yang dibekukan.
8. Setelah sync selesai, tarik state server dan periksa SQLite lokal mengikuti server-wins.
9. Ulangi force close atau restart dengan outbox pending dan pastikan item, ID, serta payload tidak hilang atau berubah.

### Metrik dan ground truth

- Urutan serta timestamp status `pending`, `retrying`, `synced` atau `done`, dan `conflict`.
- Jumlah percobaan, jeda backoff aktual, hasil setiap percobaan, dan state terminal.
- Persistensi outbox serta `clientItemId` setelah force close dan restart.
- Kesamaan resolution fields pada retry dengan ID yang sama.
- Jumlah efek pada alert dan jumlah AdminLog. Retry idempoten tidak boleh menghasilkan AdminLog ganda.
- Respons 409 dan current-server-state untuk konflik dengan ID berbeda.
- Kesesuaian state akhir SQLite dengan server-wins.
- Retensi item outbox lama sesuai kontrak terminal, tanpa age-pruning.
- Ground truth berasal dari log Sync Center, snapshot outbox dan SQLite, request dan response logs, packet capture bila diperlukan, snapshot alert dan AdminLog PostgreSQL, serta rekaman layar bila berguna.

### Prinsip lulus dan interpretasi

Kasus lost response hanya lulus jika retry dengan ID yang sama tidak menggandakan efek, tidak mengubah resolution fields, dan berakhir pada state lokal yang konsisten dengan commit server. Konflik dengan ID berbeda harus mengikuti kontrak 409 current-server-state dan tidak disamakan dengan retry idempoten.

State `conflict` dan `done` harus mempunyai perilaku terminal yang jelas. Item tidak boleh terus retry tanpa aturan, tetapi juga tidak boleh dihapus sebelum state dan artefaknya cukup untuk audit. Batas jumlah retry, backoff, dan waktu menunggu terminal **Ditetapkan sebelum pengujian**; penentuan selesai berdasarkan state change, bukan fixed sleep.

## 9.7 B5: Kinerja API, Beban Representatif, dan Otorisasi Stasiun

**Terkait dengan:** RQ4.

### Tujuan

Menguji login, refresh, manifest, pull, resolve, dan `POST /api/readings` secara konkuren, termasuk penggunaan JWT `mobileAuth`. Pengujian mengumpulkan average response time, throughput RPS, error rate pada PostgreSQL dengan Prisma 7.7, serta penegakan 401/403 untuk akses lintas stasiun.

### Pemisahan workload

Login, sync, dan resolve mempunyai karakter kerja yang berbeda. Oleh karena itu, hasil tidak digabung menjadi satu workload campuran tanpa label. Setiap workload dipisahkan berdasarkan:

- endpoint dan metode;
- ukuran page untuk manifest atau pull;
- dataset serta jumlah data yang terlibat;
- konkurensi;
- durasi beban;
- kondisi cache atau keadaan sesi yang relevan;
- jenis operasi baca atau tulis.

Workload campuran dapat ditambahkan hanya setelah hasil per endpoint tersedia, dan komposisinya harus dicatat. Nilai page size, konkurensi, durasi, ramp-up, dan target beban **Ditetapkan sebelum pengujian**.

### Prosedur kinerja

1. Catat perangkat keras aktual, versi perangkat lunak, konfigurasi PostgreSQL dan Prisma 7.7, dataset, page size, konkurensi, serta durasi setiap run.
2. Jalankan dan validasi warm-up sesuai aturan yang ditetapkan, lalu pisahkan data warm-up dari run pengukuran.
3. Uji login, refresh, manifest, pull, resolve, dan `POST /api/readings` sebagai workload yang dapat dibedakan.
4. Jalankan kondisi konkuren sesuai matriks beban yang telah dibekukan.
5. Catat average, median, P95, P99, throughput RPS, error rate, timeout, status 5xx, dan expected 4xx secara terpisah.
6. Pantau CPU, RAM, dan jumlah koneksi basis data selama run.
7. Simpan hasil mentah per run serta konfigurasi load generator tanpa mencampur endpoint yang berbeda dalam satu statistik tanpa label.

Timeout dan 5xx dilaporkan sebagai kegagalan layanan atau ketidakmampuan memenuhi beban, terpisah dari 4xx yang memang diharapkan pada pengujian autentikasi dan otorisasi. Expected 4xx tidak boleh dihitung sebagai 5xx, tetapi tetap dilaporkan agar distribusi respons transparan.

### Matriks autentikasi dan otorisasi mobile

Pengujian otorisasi dilakukan pada endpoint station-scoped yang relevan. Prinsipnya, kegagalan autentikasi menghasilkan 401, sedangkan identitas yang terautentikasi tetapi tidak berhak menghasilkan 403 sesuai kontrak API yang dibekukan.

| Kasus | Kondisi | Prinsip hasil yang diharapkan |
|---|---|---|
| Token tidak ada | Request tanpa JWT | 401, tanpa data stasiun |
| Token tidak valid | JWT tidak dapat divalidasi | 401, tanpa data stasiun |
| Token kedaluwarsa | JWT valid secara format tetapi kedaluwarsa | 401 dan sync tidak berjalan |
| Stasiun lain | Pengguna sah meminta stasiun yang bukan lingkupnya | 403, tanpa kebocoran data lintas stasiun |
| `SUPER_ADMIN` | Peran mencoba mengakses jalur mobile station-scoped yang membatasi peran tersebut | Ditolak, dengan status sesuai kontrak dan tanpa data stasiun |
| `ADMIN_LOCATION` tanpa stasiun | `ADMIN_LOCATION` memiliki station null | Ditolak, tanpa fallback ke seluruh stasiun |
| Manipulasi query stasiun | Parameter station diubah atau ditambahkan | Tidak dapat meningkatkan akses; permintaan di luar lingkup ditolak |
| Akses sah | Pengguna dan stasiun sesuai | Hanya data dalam lingkup stasiun yang dikembalikan |

Nilai respons detail untuk kasus peran khusus dibekukan sebelum pengujian. Apa pun status yang dipilih dalam kontrak, akses tidak sah harus gagal tertutup dan tidak membocorkan data stasiun lain.

### Ingest dengan X-API-Key

`POST /api/readings` menggunakan `X-API-Key` secara terpisah dari JWT `mobileAuth`. Pengujian ingest tidak boleh menganggap keberhasilan `mobileAuth` sebagai bukti validasi API key. Kondisi yang diuji meliputi:

- API key valid;
- API key tidak ada atau tidak valid;
- request tanpa JWT mobile yang mencoba menggantikan otorisasi API key;
- ingest konkuren dengan `(deviceId, unixTime)` yang sama;
- ingest konkuren dengan timestamp sama tetapi `deviceId` berbeda.

Untuk ingest konkuren dengan kunci yang sama, duplicate delivery dapat terjadi, tetapi hasil persistensi harus tetap mengikuti constraint keunikan dan tidak menghasilkan baris ganda. Timestamp yang sama pada perangkat berbeda harus tetap diperlakukan sebagai pembacaan berbeda. Data yang gagal autentikasi tidak boleh tersimpan.

### Metrik dan ground truth

- Average response time, median, P95, dan P99 per endpoint dan page size.
- Throughput RPS, error rate, timeout, 5xx, dan expected 4xx secara terpisah.
- CPU, RAM, serta koneksi basis data selama setiap run.
- Status dan isi respons untuk setiap baris matriks autentikasi dan otorisasi.
- Keberhasilan pembatasan lintas stasiun dan penolakan manipulasi parameter.
- Hasil API key tidak valid dan jumlah baris untuk ingest konkuren dengan kunci sama.
- Ground truth berasal dari hasil load test mentah, log API, log SQL atau PostgreSQL, snapshot basis data, metrik resource, serta matriks identitas dan stasiun yang disimpan sebelum run.

### Prinsip lulus dan interpretasi

Ambang response time, throughput, timeout, 5xx, dan resource yang dapat diterima **Ditetapkan sebelum pengujian**. Pengujian kinerja tidak dinyatakan berhasil hanya berdasarkan average. P95, P99, distribusi, timeout, dan 5xx tetap diperhitungkan.

Pada aspek otorisasi, satu kebocoran data lintas stasiun merupakan kegagalan terlepas dari rata-rata status yang benar. Pengujian `X-API-Key` dan `mobileAuth` dilaporkan sebagai mekanisme yang berbeda.

## 10. Matriks Eksperimen

Semua repetisi dalam matriks mengikuti prinsip Bagian 8. Rencana awal 30 run per kombinasi hanya titik awal praktis, bukan ukuran sampel final yang dijamin. Jumlah akhir **Ditetapkan sebelum pengujian**. Semua nilai numerik lain yang belum diberikan dalam rancangan juga **Ditetapkan sebelum pengujian**.

| ID | RQ | Independent variables | Controls | Dataset/profile | Repetitions | Metrics/ground truth | Evidence | Pass principle |
|---|---|---|---|---|---|---|---|---|
| A1 | RQ1 | MQTT vs HTTP; jaringan normal vs terganggu; cold vs warm/persistent | Payload, device, server, `ingestTelemetry`, TLS atau perbedaan eksplisit, lama run, warm-up, urutan acak | Payload identik; bandwidth, RTT, jitter, packet loss numerik Ditetapkan sebelum pengujian | Titik awal 30 run/kombinasi; final Ditetapkan sebelum pengujian | Transport RTT, persistence latency, server processing, overhead, kuota, PDR; manifest, pcap, PostgreSQL | Manifest, pcap, broker/server/ingest logs, query PostgreSQL, config run | Kriteria komparatif dan ambang Ditetapkan sebelum pengujian; PDR berbasis unique persisted, bukan ACK |
| A2 | RQ2 | Lama outage; reboot mid-backfill; outage kedua; live traffic jika didukung | Sampling 5 menit, device, server, ingest, aturan backfill, perlakuan alert backfill | 1 jam, 6 jam, 24 jam atau lebih; manifest `(deviceId, unixTime, payloadHash)` | Titik awal 30 run/kombinasi; final Ditetapkan sebelum pengujian | Data Loss Rate target 0%, Data Recovery Rate records/second, integritas, duplicate delivery vs persistence; manifest vs PostgreSQL | MicroSD manifest, device/ingest logs, commit timestamps, PostgreSQL counts/queries/snapshots | Target loss 0%, isi valid, tidak ada duplicate persistence, recovery mencapai final commit; belum merupakan hasil |
| B1 | RQ3 | Fresh-install; initial sync utuh vs interrupted/resumed; online vs offline; cold vs warm UI | Dataset seed, waktu referensi umur, build aplikasi, LAN profile, definisi UI-ready | Raw 30 hari, agregat hari 31-90, kasus hari 30/31/90/>90 | Titik awal 30 run/kombinasi; final Ditetapkan sebelum pengujian | Initial sync data/UI-ready time, offline UI load, akurasi raw/agregat, zero offline request; expected dataset vs SQLite | Seed dan expected data, SQLite snapshots, network/app logs, pcap, screen recording bila berguna | Data lokal akurat, resume benar, histori tampil tanpa crash/blank, tidak ada request offline; ambang waktu Ditetapkan sebelum pengujian |
| B2 | RQ3, RQ4 | Airplane mode; force close/reopen; token valid/invalid/expired; logout | Cache awal, build aplikasi, dataset, kontrak sesi dan cache | Histori lokal seeded; token dan identitas uji yang dikendalikan | Titik awal 30 run/kombinasi; final Ditetapkan sebelum pengujian | Histori tanpa crash/blank, token SecureStore, token absence di SQLite/AsyncStorage/logs, sync dan cached viewing; storage/log inspection | SQLite snapshots, SecureStore/AsyncStorage checks, app/network logs, API responses, rekaman layar bila berguna | Offline viewing dan persistensi sesuai kontrak; sync ditolak setelah expiry; logout benar; persistensi tidak disebut bukti keamanan penuh |
| B3 | RQ3 | Full vs delta; sukses vs gagal; interrupted/resumed; kategori data dan batas retensi | Dataset identik, cursor awal, page size, waktu retensi, aturan pruning | Cursor `(createdAt,id)` dan `(updatedAt,id)`; backdated data, timestamp sama, alert lama, hari 30/31/90/>90, outbox lama | Titik awal 30 run/kombinasi; final Ditetapkan sebelum pengujian | Bytes, response rows, cursor, kelengkapan, resume, pruning; expected dataset vs SQLite | Full/delta responses, transfer logs, cursor logs, SQLite sebelum/sesudah, outbox logs | Efisiensi tidak mengorbankan kelengkapan; pruning hanya setelah sukses; active alert lama dan outbox terjaga |
| B4 | RQ3 | Online/offline; retry/backoff; same vs different ID; lost response; restart; Admin Web conflict | Alert awal, payload resolusi, UUID `clientItemId`, aturan server-wins dan terminal state | Outbox seeded; commit-then-lost-response; 409 current-server-state; outbox lama | Titik awal 30 run/kombinasi; final Ditetapkan sebelum pengujian | State transitions, retry, resolution fields, alert/AdminLog effects, server-wins; server vs SQLite/outbox | Sync Center/outbox logs, request/response logs, alert/AdminLog snapshots, SQLite snapshots | Same-ID retry idempoten tanpa field berubah atau audit ganda; different-ID conflict sesuai 409; terminal state dan retensi benar |
| B5 | RQ4 | Endpoint, page size, konkurensi, durasi, identitas, peran, stasiun, API key, duplicate ingest | Hardware aktual, dataset, versi, PostgreSQL/Prisma 7.7, warm-up, workload definition | Login, refresh, manifest, pull, resolve, readings; matriks auth dan `X-API-Key`; semua nilai beban Ditetapkan sebelum pengujian | Titik awal 30 run/kombinasi; final Ditetapkan sebelum pengujian | Average, median, P95, P99, RPS, errors, timeout, 4xx/5xx, CPU/RAM/DB connections; raw load results, SQL/PostgreSQL | Load results, API/SQL logs, resource metrics, auth matrix, config/dataset records | Ambang Ditetapkan sebelum pengujian; expected 4xx dipisah dari timeout/5xx; akses lintas stasiun dan API key invalid harus gagal tertutup |

## 11. Artefak Bukti dan Pengelolaan Data

Setiap klaim pada hasil penelitian harus dapat ditelusuri ke run ID dan artefak mentah. Artefak berikut disimpan tanpa menimpa versi sebelumnya:

1. **Run ID immutable dan manifest run**, berisi waktu, kondisi, versi, konfigurasi, dataset, profil jaringan, repetisi, dan status run.
2. **Manifest mentah ESP32/MicroSD**, berisi `deviceId`, `unixTime`, dan `payloadHash`, termasuk data yang gagal atau belum terkirim.
3. **Packet captures**, dengan titik capture, waktu, interface, dan ruang lingkup traffic yang dicatat.
4. **Log broker, server, dan ingest**, dengan timestamp serta korelasi ke run ID atau pembacaan.
5. **PostgreSQL counts, queries, dan snapshots**, termasuk query duplikasi, missing keys, hash mismatch, commit, alert, dan AdminLog.
6. **Snapshot SQLite mobile**, sebelum dan sesudah sync, restart, pruning, retry, dan konflik sesuai skenario.
7. **Log Sync Center dan outbox**, berisi `clientItemId`, payload yang relevan, status, retry, respons, dan state terminal.
8. **Hasil mentah API load test**, dipisahkan per endpoint, page size, konkurensi, dan run.
9. **Versi konfigurasi dan lingkungan**, termasuk build aplikasi, firmware, server, basis data, dan konfigurasi jaringan.
10. **Log aplikasi, jaringan, dan SQL mobile**, untuk membuktikan sumber data, request, dan perubahan lokal.
11. **Rekaman layar bila berguna**, terutama untuk UI-ready, blank screen, tampilan offline, dan perubahan status Sync Center.

Token dan secret tidak disimpan dalam bentuk terbuka pada artefak publikasi. Pemeriksaan ketidakhadiran token pada log tetap didokumentasikan tanpa menyalin token aktual ke laporan.

Struktur direktori penyimpanan, format nama file, skema manifest, format timestamp, serta mekanisme checksum atau perlindungan terhadap perubahan **Ditetapkan sebelum pengujian**. Data olahan harus dapat ditelusuri kembali ke data mentah. Hasil negatif dan run gagal tidak dibuang.

## 12. Prinsip Umum Lulus, Gagal, dan Validitas

### 12.1 Prinsip lulus atau gagal

1. Kriteria lulus atau gagal ditentukan sebelum melihat hasil utama.
2. Target 0% Data Loss Rate hanya berlaku sebagai target A2 dan dibuktikan dengan manifest independen serta PostgreSQL.
3. Kesuksesan transport tidak disamakan dengan kesuksesan persistensi.
4. Duplicate delivery dan duplicate persistence dinilai terpisah.
5. Respons yang lebih cepat atau lebih kecil tidak lulus jika data tidak lengkap, integritas gagal, atau state akhir salah.
6. Tampilan yang terbuka tidak lulus sebagai offline-first jika datanya berasal dari fetch server atau tidak sesuai dengan SQLite.
7. Pruning hanya dinilai sah setelah sinkronisasi berhasil dan harus mengikuti pengecualian active alert serta outbox.
8. Retry idempoten tidak boleh mengubah resolution fields atau membuat efek alert dan AdminLog ganda.
9. Expected 4xx pada auth dibedakan dari timeout dan 5xx pada evaluasi beban.
10. Persistensi SecureStore tidak diklaim sebagai bukti keamanan menyeluruh.
11. Semua ambang numerik yang belum ditentukan berstatus **Ditetapkan sebelum pengujian**.

### 12.2 Validitas run

Sebuah run dapat dinyatakan tidak valid hanya jika memenuhi alasan yang telah ditetapkan, misalnya ground truth tidak lengkap, profil jaringan tidak diterapkan sesuai konfigurasi, dataset awal berbeda tanpa disengaja, atau timestamp tidak dapat diinterpretasikan. Alasan dan bukti invalidasi disimpan.

Run yang valid tetapi menghasilkan kehilangan data, error, konflik, atau kinerja buruk tetap menjadi hasil penelitian. Run tersebut tidak boleh diganti hanya karena tidak mendukung hipotesis.

### 12.3 Pengambilan keputusan sebelum hasil

Sebelum run utama, peneliti menetapkan:

- kombinasi kondisi yang wajib selesai;
- jumlah repetisi dan aturan penambahan run;
- aturan penghentian serta timeout;
- metode statistik dan confidence interval jika digunakan;
- ambang lulus atau gagal;
- perlakuan terhadap outlier dan run tidak selesai;
- aturan pelaporan hasil negatif.

Dengan demikian, keputusan tidak disesuaikan setelah hasil terlihat.

## 13. Prioritas Ruang Lingkup

Prioritas inti penelitian adalah **A1, A2, B1, B2, B3, dan B4**. Bagian tersebut membentuk kontribusi utama mengenai transportasi telemetri, recovery, ketersediaan offline, konsistensi sinkronisasi, retensi, idempotensi, dan konflik.

Pada **B5**, pengujian autentikasi dan otorisasi tetap penting dan tidak boleh dihilangkan. Jika waktu terbatas, pengujian RPS tinggi atau load testing berat dapat menjadi prioritas sekunder. Pengurangan beban pengujian kinerja harus dicatat sebagai batas cakupan, bukan digantikan dengan klaim bahwa API telah teruji pada semua beban.

Pemisahan prioritas ini menjaga keamanan akses stasiun sebagai bagian inti, sambil memungkinkan cakupan performa berat disesuaikan tanpa mengurangi kejujuran pelaporan.

## 14. Keterbatasan Penelitian

1. Hasil pada LAN tidak otomatis berlaku pada public internet karena perbedaan latensi, jitter, packet loss, middlebox, dan kondisi jalur.
2. Hasil perbandingan protokol tidak otomatis berlaku pada setiap jaringan, perangkat, broker, server, atau konfigurasi TLS.
3. Hasil mobile terikat pada build aplikasi, dataset, kondisi perangkat, dan aturan retensi yang diuji.
4. Jumlah repetisi yang praktis dapat membatasi presisi ekor distribusi, khususnya P95 dan P99. Keterbatasan ini harus dilaporkan bersama confidence interval jika memungkinkan.
5. Jika clock synchronization tidak memadai, penelitian hanya melaporkan latensi transport perangkat dan waktu pemrosesan server secara terpisah, bukan latensi end-to-end yang tidak valid.
6. Packet capture menjelaskan byte pada titik pengamatan tertentu. Hasilnya tidak boleh digeneralisasi sebagai total kuota pada semua titik jaringan tanpa penjelasan layer dan ruang lingkup capture.
7. Dukungan live traffic selama backlog draining bergantung pada implementasi. Jika tidak tersedia, kondisi tersebut menjadi keterbatasan dan tidak diklaim telah diuji.
8. Pengujian SecureStore tidak mencakup rooted device atau compromised OS kecuali kondisi tersebut benar-benar dirancang dan diuji.
9. Jika load testing berat menjadi sekunder, kesimpulan B5 dibatasi pada beban yang benar-benar dijalankan. Pengujian otorisasi tetap menjadi bagian wajib.
10. Pengujian tidak membuktikan keandalan di luar kondisi, durasi, dataset, dan konfigurasi yang dicakup oleh matriks eksperimen.

## 15. Checklist Sebelum Eksekusi

Checklist berikut harus diselesaikan dan ditandatangani dalam catatan penelitian sebelum run utama. Status "selesai" memerlukan bukti konfigurasi atau hasil pilot, bukan hanya asumsi.

### 15.1 Pembekuan sistem dan konfigurasi

- [ ] Judul dan ruang lingkup eksperimen telah disepakati tanpa mengubah dua wilayah utama penelitian.
- [ ] Versi firmware, aplikasi, broker, API, PostgreSQL, Prisma 7.7, dan dependensi terkait telah dibekukan serta disimpan.
- [ ] Konfigurasi MQTT QoS 1, `mqtt-ingest`, HTTP, `ingestTelemetry`, TLS, cursor, retry, backoff, retensi, dan outbox telah dibekukan.
- [ ] Build dan konfigurasi setiap run dapat diidentifikasi melalui run ID immutable.
- [ ] Perbedaan konfigurasi yang tidak dapat dikontrol telah dicatat sebagai sumber keterbatasan.

### 15.2 Dataset dan kondisi awal

- [ ] Dataset seed tetap telah dibuat bersama expected rows, expected aggregates, alert, cursor, dan outbox.
- [ ] Kasus hari ke-30, 31, 90, dan lebih dari 90 telah tersedia.
- [ ] Active alert lebih tua dari 90 hari, resolved alert lebih tua dari 90 hari, dan outbox lama telah tersedia untuk skenario yang relevan.
- [ ] Late backdated readings, timestamp cursor yang sama, update alert lama, dan kondisi konflik telah tersedia.
- [ ] Prosedur reset state antar-run telah diuji dan menghasilkan kondisi awal yang konsisten.
- [ ] Interval sampling 5 menit serta expected records untuk setiap outage telah diverifikasi.

### 15.3 Profil jaringan dan beban

- [ ] Bandwidth, RTT, jitter, dan packet loss numerik untuk setiap profil telah ditetapkan.
- [ ] Lama run, warm-up, urutan acak protokol, serta perlakuan cold dan warm/persistent connection telah ditetapkan.
- [ ] Perlakuan TLS telah disamakan atau perbedaannya telah didokumentasikan.
- [ ] Durasi outage 1 jam, 6 jam, 24 jam atau lebih, reboot mid-backfill, dan outage kedua telah dimasukkan ke matriks run.
- [ ] Dukungan live traffic selama backlog draining telah diperiksa dan dicatat.
- [ ] Page size, konkurensi, durasi, ramp-up, dan komposisi setiap workload B5 telah ditetapkan.

### 15.4 Clock synchronization dan ground truth

- [ ] Metode clock synchronization, offset, dan ketidakpastian timestamp telah dicatat.
- [ ] Aturan pelaporan latensi terpisah telah disiapkan jika sinkronisasi jam tidak memadai.
- [ ] Manifest independen ESP32/MicroSD telah menghasilkan `deviceId`, `unixTime`, dan `payloadHash`.
- [ ] Query pembanding PostgreSQL untuk missing keys, hash mismatch, unique rows, dan duplicate rows telah divalidasi.
- [ ] Packet capture telah divalidasi untuk mengukur byte on-wire pada titik pengamatan yang ditetapkan.
- [ ] Dataset seed dan snapshot SQLite telah divalidasi sebagai ground truth mobile.

### 15.5 Rumus, repetisi, dan kriteria keputusan

- [ ] Rumus PDR, Data Loss Rate, Data Recovery Rate, latensi, initial sync, offline UI load, dan delta transfer telah disepakati.
- [ ] Unique key `(deviceId, unixTime)` telah digunakan dalam seluruh query dan analisis.
- [ ] Duplicate delivery dan duplicate persistence mempunyai definisi serta perhitungan terpisah.
- [ ] Satu run telah ditetapkan sebagai unit eksperimen.
- [ ] Rencana awal 30 run per kombinasi telah dievaluasi melalui pertimbangan pilot dan kebutuhan presisi; jumlah final telah ditetapkan sebelum run utama.
- [ ] Statistik median, P95, distribusi, serta confidence interval jika memungkinkan telah direncanakan.
- [ ] B5 telah merencanakan average, median, P95, P99, RPS, timeout, expected 4xx, 5xx, CPU, RAM, dan koneksi basis data.
- [ ] Aturan penghentian, timeout, invalidasi run, outlier, dan pengulangan telah ditetapkan sebelum melihat hasil.
- [ ] Ambang lulus atau gagal telah ditetapkan tanpa mengubah target A2 0% menjadi klaim hasil.
- [ ] Aturan untuk mempertahankan dan melaporkan hasil negatif telah disepakati.

### 15.6 Instrumentasi dan prosedur skenario

- [ ] Timestamp broker, server, ingest, commit, UI-ready, dan outbox telah diuji keterbacaannya.
- [ ] Zero server request saat offline dapat dibuktikan melalui log jaringan dan packet capture.
- [ ] Pemeriksaan token di SecureStore, SQLite biasa, AsyncStorage, dan log telah divalidasi tanpa membocorkan secret ke laporan.
- [ ] Perlakuan alert terhadap data backfill dan data live telah ditetapkan serta dicatat.
- [ ] Skenario lost response setelah commit dapat dibuktikan dengan log server dan jaringan.
- [ ] Matriks autentikasi telah mencakup token hilang, invalid, expired, stasiun lain, `SUPER_ADMIN`, `ADMIN_LOCATION` dengan station null, serta manipulasi query stasiun.
- [ ] `X-API-Key` untuk `POST /api/readings` telah diuji terpisah dari `mobileAuth`, termasuk API key invalid dan ingest konkuren dengan kunci sama.
- [ ] Pengamatan asynchronous menggunakan event atau state change dengan batas waktu, bukan fixed sleep sebagai metodologi keberhasilan.

### 15.7 Pilot dan penyimpanan data mentah

- [ ] Pilot run telah dilakukan untuk memvalidasi instrumentasi, estimasi variabilitas, prosedur reset, dan kelayakan beban.
- [ ] Data pilot dipisahkan dari run utama dan tidak diam-diam digabungkan untuk memperbaiki hasil.
- [ ] Struktur penyimpanan run ID, manifest, packet capture, log, query, snapshot, load results, konfigurasi, dan rekaman layar telah tersedia.
- [ ] Format timestamp, nama file, dan mekanisme perlindungan artefak dari perubahan telah ditetapkan.
- [ ] Kapasitas penyimpanan data mentah dan backup telah diperiksa.
- [ ] Setiap artefak dapat ditelusuri ke konfigurasi dan run yang menghasilkannya.
- [ ] Prosedur analisis telah diuji menggunakan data pilot sebelum run utama dimulai.

## 16. Kriteria Kesiapan Metodologi

Rancangan dianggap siap untuk run utama ketika seluruh checklist yang berlaku telah memiliki bukti, seluruh nilai `Ditetapkan sebelum pengujian` telah diganti pada protokol pelaksanaan dengan nilai yang disetujui, dan matriks run final telah dibekukan. Dokumen perencanaan ini tetap mempertahankan penanda tersebut agar tidak ada angka yang direkayasa sebelum keputusan metodologis dibuat.

Pelaksanaan eksperimen kemudian harus menghasilkan laporan yang memisahkan konfigurasi, hasil per run, statistik, kegagalan, keterbatasan, dan interpretasi. Dengan pemisahan ini, penelitian dapat mengevaluasi transportasi telemetri dan aplikasi offline-first secara terukur tanpa mengubah target pengujian menjadi klaim hasil.
