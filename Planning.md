# Planning - Nyawit Mobile (Offline untuk Admin Lokasi)

> Lokasi: `D:\School\Project\Soil_Monitoring_System\nyawit mobile\`
> Induk: `D:\School\Project\Soil_Monitoring_System\apps` (Next.js 16 + Prisma + PostgreSQL + MQTT)
> Aktor fokus: **Admin Lokasi** (1 user = 1 station). Super Admin tetap web-only.
> Status: **seluruh keputusan difinalkan pada 24 Dec 2026. Kode belum dimulai. Fase berikutnya adalah M1.** Feasibility review selesai 19 Nov 2026 dengan verdict **layak** (lihat §11).

## 1. Tujuan

Admin Lokasi bekerja di kebun gambut yang sinyalnya putus-nyambung. Aplikasi harus:

1. Bisa buka dashboard 1 stasiun, grafik, dan alert **tanpa internet** dari SQLite.
2. Bisa resolve alert **offline** dengan catatan teks, lalu terkirim otomatis saat online tanpa resolve atau audit dobel.
3. Sync hemat kuota dan selalu scoped ke `stationId` dari JWT, bukan semua stasiun.
4. Tidak merusak arsitektur `apps/` yang sudah jalan: ingest MQTT/HTTP, Prisma, PostgreSQL, dan Auth.js web.

Non-tujuan v1: CRUD station/device/user dari HP, prediksi AI berat di HP, realtime MQTT di HP, ack alert, foto bukti, cache peta offline, push HIGH alert, dan target iOS. Android adalah target pertama dan satu-satunya target v1.

## 2. Keputusan Arsitektur

| Pilihan | Keputusan | Alasan |
|---|---|---|
| Platform mobile | **Expo React Native + TypeScript + SQLite (`expo-sqlite`)** | Offline-first beneran, bukan sekadar cache browser. Android dibangun lebih dulu; iOS bukan target v1. PWA tidak dipakai untuk v1 karena keterbatasan background-sync dan risiko storage di-evict. |
| Backend | Tetap `apps/` Next.js, tambah namespace **`/api/mobile/v1/*`** | HP hanya bicara REST JSON versioned, bukan Server Component. Endpoint umum yang sudah ada menjadi referensi query dan scoping, bukan kontrak yang langsung dipakai HP. |
| DB server | **PostgreSQL tetap source of truth permanen** | Sensor readings masuk langsung ke PostgreSQL lewat ingest server. SQLite mobile hanya cache + outbox; menghapus cache HP tidak pernah menghapus data server. |
| Ingest sensor | Tetap **hybrid: MQTT utama + HTTP fallback**, satu pipeline `lib/ingest.ts` | `services/mqtt-ingest` dan `POST /api/readings` memanggil `ingestTelemetry()` yang sama. Mobile bukan jalur ingestion. |
| Mobile sync | **HTTPS `/api/mobile/v1/*` (request/response + outbox)**, bukan MQTT | MQTT untuk telemetri sensor; HTTPS untuk sync dan tindakan manusia. Lihat §2.1. |
| Auth mobile | **Login/JWT mobile khusus + helper `mobileAuth` Bearer** | Memakai ulang validasi user web tanpa mengubah Auth.js. Token di Expo SecureStore, sesi/refresh 30 hari, refresh online-only. Detail di §4.5. |
| Foto bukti | **M3 terpisah**, disimpan di Cloudflare | Upload foto tidak boleh menahan resolve teks. Foto yang masuk ditampilkan lewat admin web berotorisasi. Layanan Cloudflare spesifik belum dipilih dan tidak ada API storage baru yang ditetapkan di plan ini. |
| Peta dan push | **M4 opsional terpisah** | Cache peta offline dan push HIGH alert bukan bagian M1, M2, atau M3. Resolve tetap lewat HTTPS jika push nanti ditambahkan. |

```
ESP32 (device_id, unix_time)
  | MQTT uplink LPA/test/nyawit -> mosquitto -> mqtt-ingest --+
  | HTTP POST /api/readings (fallback, X-API-Key) ------------+-> ingestTelemetry() -> PostgreSQL
  |                                                            |
Server <- MQTT retained downlink <topic>/<deviceId>/config -----+  (sampling, threshold, pipe geometry)
  |  cron offline-check, alert engine
  v
/api/mobile/v1/* (auth + manifest + pull + resolve)
  |  HTTPS, Bearer JWT, stationId dari claims
  v
Nyawit Mobile (Expo + TypeScript + SQLite)
  |- cache 1 stasiun: station, devices, readings, agregat harian, alerts
  |- outbox_jobs: resolve alert (M2)
  |- UI: Dashboard, Monitoring, Alert, Sync Center
```

### 2.1 Kenapa mobile pakai HTTP, bukan MQTT

Kita tidak meninggalkan MQTT. Pembagiannya tetap sesuai dokumentasi `docs/10-November-Achitexture-Exploration.md §1, §6`:

- **MQTT = jalur device -> server.** Payload kecil (~100 byte), frekuensi tinggi tiap sampling interval, butuh downlink retained config, QoS 1, dan keep-alive yang irit baterai ESP32. Header 2 byte versus header HTTP besar memang menguntungkan telemetri.
- **HTTPS = jalur manusia -> server (Nyawit Mobile).** Yang disync adalah bundle readings, agregat, devices, dan alerts sesekali, lalu koneksi putus. Aksi manusia butuh semantik request/response yang tegas: 200/400/401/403/404/409, idempotency `clientItemId`, dan audit `AdminLog`.

Kenapa MQTT tidak cocok untuk sync HP Admin Lokasi:

1. **Auth dan scoping.** MQTT sekarang `allow_anonymous true` (`mosquitto/mosquitto.conf:4`), sedangkan HTTP device memakai shared `DEVICE_API_KEY`. Mobile butuh auth per user dan enforce `stationId` dari JWT. ACL per user di broker menambah kerja dan membuka broker ke publik tanpa kebutuhan yang jelas.
2. **Payload dan pola akses.** HP butuh `GET manifest` dan `GET pull?category=...&cursor=...`, bukan subscribe stream mentah. Emulasi RPC di atas MQTT dengan reply topic dan correlation id adalah over-engineering untuk aksi beberapa kali sehari.
3. **Offline berhari-hari.** Koneksi MQTT persistent boros baterai HP. Pola mobile yang benar: baca/tulis SQLite, antrekan resolve, kirim batch saat online, lalu putus.
4. **Konflik manusia.** Resolve dobel butuh 409, pesan manusiawi, dan server-menang. HTTP sudah menyediakan semantik ini; di MQTT harus dirancang sendiri.
5. **Latensi bukan masalah.** Selisih 50-100 ms tidak terasa untuk satu resolve atau sync berkala. Yang terasa adalah gagal auth, payload terlalu besar, dan pengiriman dobel.

M4 opsional dapat menambahkan push notifikasi HIGH. Push hanya mempercepat pemberitahuan, bukan menggantikan sync HTTPS atau endpoint resolve.

## 3. Scope Fungsional v1 (Admin Lokasi saja)

V1 mencakup M1 dan M2 berikut:

- **Auth**: login email+password, silent refresh saat online, logout, dan ganti password online-only. Aturan sesi dan ganti perangkat ada di §4.5.
- **Dashboard 1 stasiun**: stat cards device aktif, open/high alert, bacaan terakhir, grafik soilMoisture/waterLevel/soilTemp/rain/pH/conductivity, `timeAgo`, dan label "Diperbarui X lalu".
- **Monitoring detail**: per metrik dan per device dengan range **Terkini/7H/30H/90H**. Terkini/7H/30H memakai raw readings; 90H memakai agregat harian. Semua dibaca dari SQLite, bukan fetch setiap layar dibuka.
- **Alert**: list OPEN/PENDING/IN_PROGRESS/RESOLVED scoped station dari SQLite, filter tipe/prioritas, detail, dan resolve. `resolutionNote` wajib berisi teks nonempty setelah `trim`; resolve offline masuk outbox.
- **Batas resolve v1**: mobile hanya menyelesaikan alert menjadi RESOLVED. **Ack tidak ada di v1.** Ack atau acknowledged berarti alert sudah diketahui dan sedang ditangani, misalnya berstatus IN_PROGRESS. Resolve berarti penanganan selesai. Mobile boleh menampilkan alert IN_PROGRESS, tetapi tidak punya aksi ack maupun transition ke IN_PROGRESS.
- **Sync Center**: tombol Sync Data, status per kategori, badge `belum terkirim N`, riwayat sync, status konflik, dan aksi abandon untuk item gagal permanen.

Yang tidak ada di v1: kelola station/device/user, mock alert, EWS config, AI training, ack, foto bukti, live mobile readings, cache peta offline, push HIGH alert, dan build iOS. Foto bukti dikerjakan sebagai M3; peta dan push sebagai M4 opsional.

## 4. Desain Data dan Sync

> Telemetri device tetap masuk PostgreSQL lewat MQTT/HTTP dan `ingestTelemetry()`. Bagian ini hanya mengatur cache dan tindakan Admin Lokasi di HP.

### 4.1 Retensi lokal 90 hari

PostgreSQL menyimpan data permanen. Retensi SQLite mobile tidak mengubah retensi server:

- **Raw readings**: simpan 30 hari terbaru per device.
- **Agregat harian**: simpan hari ke-31 sampai ke-90 per device untuk range 90H. Isi agregat mengikuti kontrak server, bukan agregasi metrik yang dihitung bebas oleh HP.
- **Alert aktif/unresolved**: tetap disimpan lokal tanpa batas umur selama masih aktif/unresolved.
- **Alert RESOLVED**: disimpan lokal selama 90 hari.
- **Pruning**: hanya berjalan setelah sync berhasil. Jangan prune otomatis hanya karena HP lama offline.
- **Outbox**: tidak pernah di-prune berdasarkan umur. Job tetap ada sampai server mengonfirmasi hasilnya, atau user secara eksplisit melakukan abandon pada kegagalan permanen.

Menghapus cache lokal hanya membersihkan salinan di HP. Data PostgreSQL, alert server, dan audit server tidak ikut terhapus.

### 4.2 Download: manifest, pull per kategori, dan cursor

Kontrak dasar:

```
GET /api/mobile/v1/sync/manifest
  -> { serverTime, bundleVersion, counts }

GET /api/mobile/v1/sync/pull?category=...&cursor=...&limit=...
  -> { category, items, nextCursor, hasMore }
```

- `stationId` tidak ada di query pull. Server wajib mengambilnya dari JWT dan menerapkan scope itu ke semua kategori.
- `deletedIds` tidak ada di manifest maupun pull karena server tidak mempunyai soft-delete/tombstone sebagai backing.
- Tidak ada satu cursor `since` untuk semua kategori. Setiap kategori punya cursor independen, response `nextCursor`, dan penanda `hasMore`.
- Kategori pull meliputi station, devices, readings, daily aggregates, alerts, dan system config. Limit readings maksimum 2.000 row per halaman; kategori lain memakai limit yang ditetapkan kontraknya.
- **Initial sync** berpaginasi dan resumable dari cursor terakhir yang sudah commit. Jika aplikasi berhenti di tengah, halaman yang belum commit diulang tanpa kehilangan halaman yang sudah masuk.
- **Subsequent sync** adalah delta per kategori dari cursor masing-masing, bukan full bundle berulang.
- Cursor delta readings memakai **`Reading.createdAt + id`**, yaitu urutan insertion server, bukan `Reading.dateTime` atau `unixTime`. Jam device dapat backdated sehingga tidak aman menjadi cursor sync.
- `Reading.createdAt` sudah ada, tetapi perlu index komposit yang sesuai untuk `(createdAt,id)`.
- Cursor delta alerts memakai **`Alert.updatedAt + id`** dan perlu index komposit station-scoped `(stationId,updatedAt,id)`.
- Nilai Prisma `BigInt`, termasuk `unixTime`, wajib dikonversi sebelum JSON serialization. Ikuti pola konversi yang sudah ada di `api/readings/route.ts:194-197`; jangan kirim BigInt mentah.
- Monitoring tidak memakai endpoint live readings. UI membaca SQLite; `sync/pull` adalah satu-satunya jalur readings masuk ke cache mobile.

**Urutan sync yang dipakai:**

1. Push outbox sampai tidak ada job aktif yang bisa diproses.
2. Ambil manifest.
3. Pull per kategori dari cursor lokal.
4. Commit setiap halaman data **dan cursor halaman itu dalam satu transaksi SQLite**.
5. Ulangi kategori tersebut sampai `hasMore=false`, lalu lanjutkan kategori berikutnya.
6. Setelah seluruh kategori berhasil, prune cache sesuai aturan §4.1.
7. Update `lastSuccessfulSync`.

Pull ditahan selama masih ada outbox item aktif. Network/5xx boleh diretry; 401 menahan sync untuk auth; kegagalan permanen membutuhkan tindakan user. User dapat abandon kegagalan permanen untuk membuka kembali sync. `lastSuccessfulSync` tidak diubah oleh sync parsial atau gagal.

### 4.3 Upload: outbox resolve dan satu service bersama

Payload job:

```
ALERT_RESOLVE { alertId, clientItemId(uuid), resolutionNote, occurredAt }
```

- Saat user resolve, HP menulis perubahan lokal, menandai resolve **PENDING_SYNC**, lalu membuat satu `outbox_jobs` dengan `clientItemId` stabil. Retry memakai `clientItemId` yang sama.
- `resolutionNote` divalidasi sebagai string yang nonempty setelah `trim`, baik di mobile maupun service server.
- **`POST /api/mobile/v1/alerts/resolve` dan `PATCH /api/alerts` web wajib memakai satu resolve service yang sama.** Service ini menangani transition guard, idempotency, konflik, validasi note, update alert, dan audit.
- Update alert dan penulisan `AdminLog` harus berada dalam **satu transaksi database**.
- Skema server menambah `Alert.clientItemId String? @unique` untuk idempotency dan `AdminLog.source: WEB|MOBILE` plus `deviceId` untuk asal audit.
- Retry dengan `clientItemId` yang sama mengembalikan **hasil resolve asli**. Resolution note, resolver, waktu resolve, dan audit tidak berubah; tidak boleh ada `AdminLog` dobel.
- Jika `clientItemId` berbeda mencoba resolve alert yang sudah RESOLVED, server mengembalikan **409 beserta state alert server saat ini**. Server menang, HP memperbarui `alerts_local`, dan outbox item menjadi terminal `conflict/done` tanpa retry tak berujung.
- Error network dan 5xx diretry dengan backoff. Response 401 menghentikan sementara pekerjaan untuk reauthentication. Error permanen lain tidak diretry otomatis dan harus diselesaikan user, termasuk opsi abandon.
- `PATCH /api/alerts` web tetap tersedia, tetapi tidak lagi punya logika resolve terpisah. Audit web memakai `source=WEB`; audit mobile memakai `source=MOBILE` dan `deviceId` dari request terverifikasi.

### 4.4 Aturan offline/online

- Saat offline, semua tampilan membaca SQLite. Resolve lokal ditandai PENDING_SYNC, job dimasukkan ke outbox, dan network requests ditahan.
- Deteksi memakai `isConnected===false` untuk menahan request. Selain itu coba kirim dan gunakan hasil `fetch` sebagai penentu; jangan bergantung pada `isInternetReachable` Android yang bisa false-positive.
- Toast gagal muat dibisukan saat offline dan diganti badge "Mode Offline - data terakhir HH:MM".
- Session/refresh berlangsung diam-diam hanya saat online. Auth expired saat offline **tidak menghapus cache dan tidak melarang cached viewing**, tetapi push/pull ditahan sampai user berhasil reauthentication online.
- Saat auth expired, cache tetap dapat dibaca. Resolve offline hanya menjadi perubahan lokal PENDING_SYNC dan tidak ditampilkan sebagai berhasil di server; pengirimannya menunggu reauthentication online.

### 4.5 Auth mobile dan aturan perangkat

- `POST /api/mobile/v1/auth/login` memakai lookup email yang sudah ada, cek status user **AKTIF**, validasi password **bcrypt**, lalu menerbitkan JWT mobile dengan claims `id`, `role`, dan `stationId`.
- Helper **`mobileAuth`** membaca `Authorization: Bearer ...` untuk semua route mobile. Auth.js web dan cookie flow web tidak diubah dan tidak diemulasi di React Native.
- Tolak **SUPER_ADMIN** dari mobile. Tolak juga **ADMIN_LOCATION dengan `stationId` null**, karena semua data mobile harus scoped ke satu stasiun.
- Tambahkan **rate limiting pada login** untuk membatasi brute force.
- Token disimpan di **Expo SecureStore**, bukan AsyncStorage atau SQLite biasa. Masa session/refresh adalah **30 hari** dan refresh hanya bisa dilakukan online.
- Silent refresh online memakai endpoint eksplisit `POST /api/mobile/v1/auth/refresh`. Jika refresh gagal karena auth expired, sync berhenti sampai login ulang; cache lokal tetap ada.
- **Logout**: hapus token dari SecureStore dan tutup akses UI sampai login berikutnya. Jangan hapus cache atau outbox diam-diam. Sebelum ganti akun/owner atau membersihkan cache owner, outbox harus kosong atau item gagal permanen sudah diabandon secara eksplisit.
- **Ganti password**: online-only. Setelah berhasil, perangkat yang dipakai membuang token mobile lalu meminta login ulang. Token di perangkat lain mengikuti masa berlaku token yang sudah diterbitkan karena v1 tidak menambah skema sesi database baru.
- **Ganti device**: login online dengan `deviceId` baru wajib. Token, cache, dan outbox tidak dipindahkan antarperangkat; device baru memulai initial sync setelah auth berhasil. Audit resolve berikutnya memakai `deviceId` perangkat tersebut.

## 5. API dan Perubahan Server untuk v1

```
POST /api/mobile/v1/auth/login
  (email, password, deviceId, appVersion) -> token + profil singkat + stationId

POST /api/mobile/v1/auth/refresh
  (Bearer token) -> token hasil refresh

GET  /api/mobile/v1/me
  -> profil + station ringkas

GET  /api/mobile/v1/sync/manifest
  -> serverTime + bundleVersion + counts

GET  /api/mobile/v1/sync/pull?category=...&cursor=...&limit=...
  -> items + nextCursor + hasMore, scoped oleh stationId JWT

POST /api/mobile/v1/alerts/resolve
  (alertId, clientItemId, resolutionNote) -> hasil resolve atau 409 + state server

POST /api/mobile/v1/sync/report
  (opsional: kirim log gagal dari HP)
```

Tidak ada `GET /api/mobile/v1/readings` di v1. List/detail monitoring membaca SQLite. `POST /api/readings` dengan `X-API-Key` tetap khusus ingest device dan tidak dipakai HP. `POST /api/mobile/v1/sync/report` bersifat opsional dan tidak menjadi blocker M1/M2.

Perubahan Prisma yang diperlukan saat implementasi, bukan dikerjakan dalam dokumen ini:

- `Alert.clientItemId String? @unique` untuk idempotency mobile.
- `AdminLog.source: WEB|MOBILE` dan `AdminLog.deviceId` untuk audit sumber.
- Index `Reading (createdAt,id)` untuk cursor insertion server.
- Index `Alert (stationId,updatedAt,id)` untuk delta alert per stasiun.
- Index lama tetap berguna untuk query yang sudah ada, tetapi **tidak dianggap cukup untuk mobile sync**.
- Tidak ada skema sesi database baru untuk aturan logout/password/device di §4.5.

## 6. Skema SQLite Mobile (draf)

```sql
stations(id, name, provinsi, kabupaten, latitude, longitude, peatType, updatedAt)
devices(id, deviceId, deviceName, status, samplingInterval, stationId, updatedAt)

readings_local(
  id, deviceId, unixTime, dateTime, createdAt,
  waterLevel, rainMeter, soilMoisture, soilTemperature,
  soilConductivity, phValue, battery, signalStrength,
  UNIQUE(deviceId, unixTime)
)

daily_reading_aggregates(
  deviceId, date, aggregateVersion, aggregatesJson, sampleCount, updatedAt,
  UNIQUE(deviceId, date)
)

alerts_local(
  id, stationId, deviceId, alertType, priority, status, message,
  resolutionNote, resolvedById, resolvedAt, updatedAt, pendingSync
)

outbox_jobs(
  id, type, payloadJson, clientItemId UNIQUE, attempts, status,
  lastError, createdAt, updatedAt
)

sync_state(key PRIMARY KEY, value)
```

Aturan skema:

- Upsert/dedup readings wajib memakai **`UNIQUE(deviceId,unixTime)`**. `unixTime` saja tidak unik karena device berbeda bisa punya timestamp sama.
- `daily_reading_aggregates.aggregatesJson` adalah payload agregat **berversi** lewat `aggregateVersion`, disertai `sampleCount` dan `UNIQUE(deviceId,date)`. Draf ini sengaja tidak menetapkan semantics avg/min/max atau rumus berbeda per metrik; itu mengikuti kontrak agregat server.
- `sync_state` menyimpan cursor independen per kategori, `bundleVersion`, `lastSuccessfulSync`, dan profil cache. Cursor halaman diupdate dalam transaksi yang sama dengan data halaman.
- `outbox_jobs.status` membedakan pending, retry, conflict/done, done, dan permanent failure. Tidak ada kolom umur yang memicu penghapusan otomatis.
- `DATABASE_VERSION` naik tiap migrasi. `ownerKey = userId+stationId` menjadi scope cache agar data owner berbeda tidak tercampur.

## 7. Struktur Folder Usulan

```
nyawit mobile/
  Planning.md            (file ini)
  README.md              (cara menjalankan dan build APK, saat implementasi)
  app.json / eas.json    (Expo config, channels dev/staging/prod)
  src/
    app/                 (Expo Router: login, dashboard, monitoring, alerts, sync)
    features/
      auth/              (LoginScreen, SecureStore session, deviceId)
      dashboard/         (stat cards dan chart dari SQLite)
      monitoring/        (Terkini/7H/30H raw + 90H agregat)
      alerts/            (list, detail, resolve form + outbox)
      sync/              (SyncCenter, history, worker UI)
    services/
      apiClient.ts       (baseUrl per env, Bearer token, offline handling)
      syncService.ts     (manifest, pull per kategori, cursor)
      outboxService.ts + syncWorker.ts + errorClassification.ts
      db.ts              (expo-sqlite init + migrasi)
      uploadService.ts   (M3 saja: upload foto bukti, bukan dependency resolve teks)
    state/               (activeStation, syncStatus, unsentCount)
    components/          (cards, badges, offline banner, chart wrapper)
  tests/                 (resolve idempotency/conflict dan sync merge sesuai fase)
```

Jangan taruh kode mobile di dalam `apps/src/` karena runtime dan build berbeda. `uploadService.ts` dan tabel `outbox_assets` baru dibuat pada M3; keduanya bukan bagian M1/M2.

## 8. Tahapan dan Acceptance

### M1: Mobile auth, sync baca, dan dashboard offline (1-2 minggu)

- Login/JWT mobile, `mobileAuth`, SecureStore, refresh online, `me`.
- Manifest dan pull paginasi per kategori dengan cursor transaksional.
- SQLite untuk station, devices, raw readings 30 hari, agregat harian hari 31-90, alerts, dan system config.
- Dashboard dan grafik offline dari SQLite. Belum ada resolve offline.

**Acceptance M1:** setelah initial sync berhasil, matikan WiFi, tutup dan buka ulang aplikasi di HP Android fisik. Dashboard tetap terbuka dari SQLite, grafik **7H dan 30H memakai raw readings**, dan grafik **90H memakai agregat harian**. Cache tetap bisa dilihat walau auth expired saat offline; sync baru ditahan sampai reauthentication online.

### M2: Outbox resolve dan Sync Center (1-2 minggu)

- Satu resolve service dipakai web dan mobile, transaksi alert+AdminLog, `clientItemId`, source audit, dan conflict handling.
- Outbox resolve, retry/backoff, PENDING_SYNC, server-menang, Sync Center, badge, dan abandon kegagalan permanen.
- Pull tertahan selama outbox aktif dan dilanjutkan setelah job selesai/diabandon.

**Acceptance M2 mencakup tepat tiga alert:**

1. **Success**: satu alert di-resolve offline dengan note valid, lalu online. Server menyimpan satu resolution dan satu AdminLog MOBILE; lokal menjadi done setelah konfirmasi.
2. **Retry idempoten**: satu alert mengalami retry network/5xx dengan `clientItemId` sama. Server mengembalikan hasil asli tanpa mengubah resolution dan tanpa membuat resolution atau AdminLog dobel.
3. **Server-wins conflict**: satu alert sudah RESOLVED di server lalu menerima attempt berbeda. Server mengembalikan 409 + state terkini, HP memperbarui lokal, dan job menjadi `conflict/done` tanpa retry tak berujung.

### M3: Foto bukti, terpisah dari resolve teks

- Foto evidence disimpan di **Cloudflare**. Layanan spesifiknya belum dipilih; jangan menganggap plan ini memilih produk atau API storage tertentu.
- `outbox_assets` dan `uploadService` hanya ada mulai M3. Resolve teks lebih dulu dan tetap berhasil walau upload foto offline, gagal, atau menunggu retry.
- Upload foto tidak boleh memblokir response resolve maupun membuat resolusi dobel.
- Admin web berotorisasi menampilkan foto yang sudah submitted, dengan scope akses yang sama terhadap station/alert.
- M3 tidak mencakup cache peta atau push HIGH alert.

### M4 opsional: Cache peta offline dan push HIGH alert

- Cache tile/peta offline untuk area kerja Admin Lokasi.
- Push notifikasi untuk HIGH alert sebagai tambahan, bukan pengganti pull sync.
- Resolve tetap lewat HTTPS dan satu resolve service. Fase ini terpisah dari M3 sehingga tidak ada lagi campuran scope foto, peta, dan push.

## 9. Risiko dan Mitigasi

- **Token expired di lapangan**: session/refresh 30 hari, SecureStore, peringatan bahwa login ulang butuh internet, dan cached viewing tetap terbuka saat offline. Sync ditahan, cache tidak dihapus.
- **Data readings membengkak**: raw dibatasi 30 hari, hari 31-90 memakai agregat harian, pull berpaginasi, dan pruning hanya setelah sync berhasil.
- **Jam device backdated/skew**: cursor readings memakai `createdAt+id` server, bukan waktu sensor. `serverTime` manifest menjadi acuan sync; `occurredAt` HP tetap dicatat sebagai waktu aksi user.
- **Resolve dari dua HP**: unique `clientItemId`, satu service transaksional, 409 untuk attempt berbeda, server-menang, dan tampilan `resolvedBy`.
- **Gagal permanen menyumbat sync**: tampilkan penyebab di Sync Center dan sediakan abandon eksplisit. Jangan retry tanpa batas dan jangan menghapus job karena umur.
- **Cache tidak konsisten setelah app berhenti**: commit halaman dan cursor dalam transaksi yang sama, lalu resume dari cursor terakhir yang committed.

## 10. Rekaman Keputusan Final (24 Dec 2026)

Semua keputusan yang sebelumnya menunggu jawaban sudah ditutup. Tidak ada keputusan terbuka yang memblokir M1.

1. **Platform**: Expo React Native + TypeScript + SQLite. Android adalah target pertama; iOS bukan target v1.
2. **Resolve v1**: hanya butuh `resolutionNote` teks nonempty setelah trim. Ack bukan requirement v1; IN_PROGRESS boleh ditampilkan, tetapi mobile hanya melakukan resolve.
3. **Foto**: M3 terpisah dengan storage Cloudflare. Upload tidak memblokir resolve teks dan foto tampil di admin web berotorisasi. Produk Cloudflare spesifik belum dipilih.
4. **Peta dan push**: cache peta offline dan push HIGH alert berada di M4 opsional, bukan M2 atau M3.
5. **Retensi**: 30 hari raw + agregat harian hari 31-90. Alert aktif tidak dibuang karena umur, resolved alert disimpan 90 hari, pruning hanya setelah sync sukses, dan outbox tidak pernah age-pruned.
6. **Sync**: push outbox -> manifest -> pull per kategori -> commit halaman+cursor secara transaksional -> ulang sampai `hasMore=false` -> prune -> update last successful sync. Initial sync resumable; delta memakai cursor independen.
7. **Cursor dan kontrak**: readings memakai `createdAt+id`, alerts memakai `updatedAt+id`. `stationId` hanya dari JWT; tidak ada `deletedIds`, single `since`, atau live mobile readings endpoint.
8. **Auth**: login/JWT mobile khusus dan `mobileAuth` Bearer, memakai validasi user yang sudah ada tanpa mengubah Auth.js web. SecureStore, session/refresh 30 hari online-only, rate limit login, dan penolakan role/station yang tidak valid sudah menjadi baseline.
9. **Resolve server**: web dan mobile memakai satu service transaksional dengan AdminLog, idempotency `Alert.clientItemId`, audit WEB/MOBILE + deviceId, retry backoff, dan 409 server-menang.
10. **Sumber data**: PostgreSQL permanen sebagai source of truth. MQTT/HTTP ingest tetap untuk sensor; HTTPS untuk sync/tindakan manusia. Mobile bukan jalur ingestion. Super Admin web-only dan satu Admin Location memegang satu station.

## 11. Hasil Feasibility Review (19 Nov 2026)

**Verdict: layak diimplementasi.** Primitif server utama sudah ada di `apps/`. Temuan review tetap dipertahankan di bawah, sedangkan keputusan penyelesaiannya sudah masuk ke §1-§10.

| Klaim plan | Realita `apps/` |
|---|---|
| `allow_anonymous true` di mosquitto | Sesuai `mosquitto/mosquitto.conf:4` |
| Scoping `stationId = session.user.stationId` | Ada di `api/alerts/route.ts`, `api/readings/route.ts`, dan `lib/devices.ts`; mobile menerapkan prinsip sama melalui JWT |
| Pipeline `ingestTelemetry()` shared | Ada di `lib/ingest.ts`, dipakai `services/mqtt-ingest` + `POST /api/readings` |
| Index lama `[stationId,status]` dan `[deviceId,dateTime]` | Ada di `schema.prisma:224` dan `:179`, berguna untuk query lama tetapi tidak cukup untuk cursor mobile sync |
| Session web 8h default, remember-me 30d | Ada di `auth.ts:6-7`, `:84`, `:105`; flow web tidak diubah |
| `PATCH /api/alerts` + `resolutionNote` + AdminLog | Ada di `route.ts:71-129`, tetapi punya gap resolve yang dirinci di §11.2 |
| Dedup composite server `@@unique([deviceId, unixTime])` | Ada di `schema.prisma:181` dan menjadi acuan perbaikan SQLite |
| `Reading.createdAt` tersedia | Sudah ada dan dipakai untuk cursor insertion; index komposit sync masih perlu ditambah |

### 11.1 Volume sync yang sudah dikoreksi

Dengan `samplingInterval` default 300 detik, satu device menghasilkan 288 readings/hari. Untuk 5 device:

- Raw 30 hari: `5 x 288 x 30` = **sekitar 43.200 row**.
- Agregat harian untuk hari 31-90: `5 x 60 hari` = **sekitar 300 row**, satu row per device per tanggal.
- Jika 90 hari disimpan raw semua: `5 x 288 x 90` = **sekitar 129.600 row**. Angka ini pembanding, bukan retensi yang dipilih.
- Initial sync raw membutuhkan **sekitar 22 halaman** pada 2.000 row/halaman, ditambah halaman agregat dan kategori lain.

Ukuran storage tidak diklaim pasti karena bergantung pada schema, index, nilai null, dan encoding SQLite. Yang jelas, raw 30 hari + agregat harian jauh lebih ringan daripada raw penuh 90 hari dan cukup untuk requirement chart M1.

Stack hasil review: Next 16.2.4, Prisma 7.7 dengan pg adapter, React 19, dan `next-auth@5.0.0-beta.25`. Tidak ada blocker legacy untuk M1.

### 11.2 Gap backend dan koreksi yang wajib dibawa ke implementasi

1. **Skema SQLite lama salah**: `unixTime UNIQUE` sendirian akan bertabrakan antardevice. Draf §6 sudah memperbaikinya menjadi `UNIQUE(deviceId,unixTime)`, mirror unique server. `panelTemperature` dan `calibrationVersion` tidak dibawa karena chart mobile tidak membutuhkannya.
2. **Auth web tidak bisa langsung dipakai RN**: Auth.js v5 beta memakai cookie/CSRF browser. Solusinya sudah diputuskan: login JWT mobile khusus yang memakai ulang lookup email, status AKTIF, bcrypt, dan claims `id/role/stationId`, lalu semua route mobile dijaga `mobileAuth` Bearer. Auth.js web tidak disentuh. SUPER_ADMIN dan ADMIN_LOCATION tanpa station ditolak; login diberi rate limit.
3. **`deletedIds` tidak punya backing**: server tidak punya soft-delete/tombstone. Field ini dihapus dari kontrak, bukan ditambal dengan field yang tidak bisa diisi dengan benar.
4. **Live readings bertentangan dengan offline-first**: endpoint mobile readings live dihapus dari v1. Monitoring membaca SQLite dan data masuk lewat `sync/pull`.
5. **Satu cursor tidak cukup**: readings dan alerts punya urutan perubahan berbeda. Kontrak kini memakai cursor per kategori, `nextCursor`, dan `hasMore`. Readings memakai `createdAt+id`; alerts memakai `updatedAt+id`.
6. **Index sync belum tersedia**: klaim lama bahwa index existing sudah cukup untuk mobile sync **dibatalkan**. Tambahkan index komposit `Reading(createdAt,id)` dan `Alert(stationId,updatedAt,id)` saat implementasi. Index lama tidak dibuang karena masih dipakai query lain.
7. **BigInt JSON**: `unixTime` tidak bisa diserialize langsung ke JSON. Pola konversi di `api/readings/route.ts:194-197` wajib dipakai ulang pada response mobile.
8. **PATCH resolve saat ini tidak punya guard**: belum ada transition/conflict/idempotency guard. Resolve berulang dapat menimpa `resolutionNote`, `resolvedById`, dan `resolvedAt`, serta dapat membuat `AdminLog` dobel.
9. **Update dan audit belum transaksional**: alert update dan penulisan audit di PATCH saat ini tidak berada dalam satu transaksi. Satu resolve service bersama wajib memperbaiki ini sebelum M2 dianggap selesai.
10. **Validasi note masih truthiness-only**: validasi sekarang hanya mengecek truthiness `resolutionNote`, sehingga string whitespace dapat lolos. Service baru wajib `trim` dan menolak hasil kosong.

### 11.3 Urutan kerja berikutnya

1. **Mulai M1**: siapkan HP Android fisik dan server LAN (`next dev -H 0.0.0.0`) agar acceptance offline bisa diuji pada kondisi nyata.
2. Implementasikan auth mobile, `me`, manifest/pull, index cursor, konversi BigInt, agregat harian, dan SQLite sesuai acceptance M1. Belum ada kode yang dibuat pada tahap planning ini.
3. Setelah M1 lolos, siapkan perubahan `Alert.clientItemId`, `AdminLog.source/deviceId`, dan satu resolve service transaksional untuk M2.
4. Implementasikan outbox dan Sync Center, lalu buktikan tiga skenario acceptance M2.
5. M3 dan M4 hanya dimulai sebagai fase lanjutan sesuai scope masing-masing; keduanya bukan prasyarat v1.
