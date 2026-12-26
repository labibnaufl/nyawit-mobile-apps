# DESIGN - Nyawit Mobile

> Panduan gaya visual dan komponen untuk aplikasi React Native Expo Nyawit Mobile.
>
> Sumber kanonik: `apps/src/app/globals.css`.  
> Mode v1: **light-first**. Token dark disiapkan sebagai referensi, bukan syarat penerimaan v1.  
> Konversi warna: nilai OKLCH dari web dikonversi ke sRGB hex untuk token React Native. Nilai hasil konversi adalah pendekatan yang dibulatkan dan harus diperiksa secara visual pada perangkat target.

## 1. Tujuan dan ruang lingkup

Dokumen ini menjadi kontrak visual untuk layar mobile v1: Login, Dashboard, Monitoring, Alerts, Sync Center, dan Profile. Arah desainnya adalah **field-operations tool** untuk Admin Lokasi yang bekerja di lahan gambut dengan koneksi tidak stabil.

Prinsip utama:

1. **Mudah dibaca di luar ruangan.** Teks, angka, status, dan waktu pembaruan data harus terbaca cepat.
2. **Kebenaran data lebih penting daripada dekorasi.** Status sinkronisasi, status alert, dan konflik harus selalu terlihat jelas.
3. **Offline adalah kondisi normal.** Data cache harus tetap dapat dibaca; keterlambatan sinkronisasi harus ditandai, bukan disembunyikan.
4. **Severity mudah dipindai.** Prioritas, status, ikon, dan label teks digunakan bersama-sama; warna tidak menjadi satu-satunya pembeda.
5. **Sentuhan besar dan aman.** Kontrol utama minimal 48dp agar mudah dioperasikan di lapangan.
6. **Konsisten dengan web tanpa menyalin implementasi web.** Token, label, dan pola visual diadaptasi; Tailwind, Radix, DOM, dan Recharts tidak disalin ke React Native.

Di luar ruang lingkup v1: CRUD station/device/user, Super Admin mobile, foto M3, peta dan push M4, iOS, serta mode gelap sebagai fitur yang wajib selesai pada v1.

## 2. Arsitektur token

Gunakan tiga lapisan token agar implementasi tidak menyebar hex acak di layar:

| Lapisan | Isi | Contoh |
|---|---|---|
| Primitive | Nilai mentah warna, spacing, radius | `#02CC01`, `16`, `14` |
| Semantic | Makna pada tema terang/gelap | `background`, `card`, `mutedForeground`, `statusDangerFg` |
| Component | Nilai khusus komponen | `buttonPrimaryBg`, `cardBorder`, `badgeWarningBg` |

Aturan:

- Komponen hanya memakai token semantic/component, bukan hex langsung.
- Perubahan tema cukup mengubah mapping semantic, bukan komponen.
- Warna metrik hanya berasal dari `globals.css`; warna hard-coded pada `soil-metrics.ts` tidak dipakai untuk chart mobile.
- Label, satuan, deskripsi, dan rentang metrik dari `soil-metrics.ts` tetap menjadi referensi domain.

Struktur implementasi yang disarankan saat scaffold dibuat:

```text
theme/
  tokens.ts        // primitive + semantic light/dark
  typography.ts    // Poppins variants
  spacing.ts       // spacing, radius, sizing
components/ui/     // primitives mobile
```

Nama file di atas adalah target implementasi, bukan berkas yang sudah dibuat oleh dokumen ini.

## 3. Warna kanonik

### 3.1 Light theme - token inti

| Token | Hex | Penggunaan |
|---|---:|---|
| `background` | `#FFFFFF` | Latar layar |
| `foreground` | `#0A0A0A` | Teks utama |
| `card` | `#FFFFFF` | Permukaan kartu |
| `cardForeground` | `#0A0A0A` | Teks pada kartu |
| `popover` | `#FFFFFF` | Menu, sheet, dialog |
| `popoverForeground` | `#0A0A0A` | Teks popover |
| `primary` | `#171717` | Aksi netral berpenekanan tinggi |
| `primaryForeground` | `#FAFAFA` | Teks di atas `primary` |
| `secondary` | `#F5F5F5` | Permukaan sekunder |
| `secondaryForeground` | `#171717` | Teks sekunder |
| `muted` | `#F5F5F5` | Area tenang, skeleton, track |
| `mutedForeground` | `#737373` | Teks pendukung dan metadata |
| `accent` | `#F5F5F5` | Hover/pressed netral |
| `accentForeground` | `#171717` | Teks accent |
| `destructive` | `#E7000B` | Bahaya, error, status kritis |
| `border` | `#E5E5E5` | Garis kartu dan pemisah |
| `input` | `#E5E5E5` | Border input |
| `ring` | `#A1A1A1` | Ring fokus netral |
| `chart1` | `#D4D4D4` | Seri netral terang |
| `chart2` | `#737373` | Seri netral sedang |
| `chart3` | `#525252` | Seri netral gelap |
| `chart4` | `#404040` | Seri netral lebih gelap |
| `chart5` | `#262626` | Seri netral tergelap |
| `sidebar` | `#FAFAFA` | Referensi permukaan navigasi web |
| `sidebarForeground` | `#0A0A0A` | Teks sidebar |
| `sidebarPrimary` | `#171717` | Aksen sidebar web |
| `sidebarPrimaryForeground` | `#FAFAFA` | Teks di atas sidebar primary |
| `sidebarAccent` | `#F5F5F5` | Item sidebar tidak aktif |
| `sidebarAccentForeground` | `#171717` | Teks item sidebar |
| `sidebarBorder` | `#E5E5E5` | Pemisah sidebar |
| `sidebarRing` | `#A1A1A1` | Fokus sidebar |

### 3.2 Brand

| Token | Nilai | Penggunaan |
|---|---:|---|
| `brand` | `#02CC01` | Logo, aksen brand, fill dekoratif, status aktif non-teks |
| `brandHover` | `#00B400` | Referensi web; pada mobile dibaca sebagai pressed/hover setara |
| `brandPressed` | `#009E00` | State ditekan dan aksen brand yang lebih kuat |
| `brandSoft` | `#D6FFD6` | Panel/latar brand sangat lembut |
| `brandText` | `#333333` | Teks utama pada form login web |
| `brandSecondaryText` | `#666666` | Label dan teks pendukung login |
| `brandPlaceholder` | `#9F9F9F` | Placeholder input |
| `brandBorder` | `#E5E5E5` | Border input login |

Catatan aksesibilitas: pasangan terang `#02CC01` dengan teks putih pada tombol kecil tidak memenuhi kontras normal. Untuk CTA mobile, gunakan varian brand yang lebih gelap atau pertahankan teks tebal/ukuran besar secara sadar. Jangan menjadikan bright green sebagai satu-satunya indikator status.

### 3.3 Warna metrik kanonik - light

Sumber tunggal: token `--metric-*` pada `globals.css`.

| Metrik | Token | Hex | Makna visual |
|---|---|---:|---|
| Kelembaban tanah | `metricMoisture` | `#00BC7D` | Hijau |
| Suhu tanah | `metricTemperature` | `#E6A826` | Amber |
| Tinggi air | `metricWater` | `#3D86FE` | Biru |
| Konduktivitas | `metricConductivity` | `#8A5CF8` | Violet |
| pH tanah | `metricPh` | `#FB2C36` | Merah |
| Curah hujan | `metricRain` | `#00B8DB` | Cyan |

Metadata domain dari `soil-metrics.ts`:

| Kunci | Label | Satuan | Rentang domain |
|---|---|---|---:|
| `soilMoisture` | Kelembaban Tanah | `%` | 0-100 |
| `soilTemperature` | Suhu Tanah | `°C` | -10-60 |
| `soilConductivity` | Konduktivitas | `µS/cm` | 0-2000 |
| `phValue` | pH Tanah | - | 0-14 |

Warna pada berkas tersebut sengaja tidak diadopsi karena bertabrakan dengan token sentral `globals.css`.

### 3.4 Pasangan status - light

| Status | Background | Foreground | Titik/ikon solid |
|---|---:|---:|---:|
| `success` | `#DEF5E9` | `#006941` | `#00BC7D` |
| `info` | `#E3EFFF` | `#2A5397` | `#3D86FE` |
| `warning` | `#FFF3DF` | `#724E00` | `#E6A826` |
| `danger` | `#FFE7E4` | `#932B2A` | `#E7000B` |
| `accent` | `#EEEBFF` | `#59419B` | `#8A5CF8` |

Badge memakai pasangan background/foreground/border sewarna. Border dibuat dari warna solid yang sama dengan alpha rendah bila token border khusus tidak tersedia.

### 3.5 Dark theme - referensi

| Token | Nilai dark |
|---|---:|
| `background` | `#0A0A0A` |
| `foreground` | `#FAFAFA` |
| `card` / `popover` / `sidebar` | `#171717` |
| `cardForeground` / `popoverForeground` / `sidebarForeground` | `#FAFAFA` |
| `primary` | `#E5E5E5` |
| `primaryForeground` | `#171717` |
| `secondary` / `muted` / `accent` / `sidebarAccent` | `#262626` |
| `secondaryForeground` / `accentForeground` / `sidebarAccentForeground` | `#FAFAFA` |
| `mutedForeground` | `#A1A1A1` |
| `destructive` | `#FF6467` |
| `border` / `sidebarBorder` | `rgba(255,255,255,0.1)` |
| `input` | `rgba(255,255,255,0.15)` |
| `ring` / `sidebarRing` | `#737373` |
| `sidebarPrimary` | `#1447E6` |
| `sidebarPrimaryForeground` | `#FAFAFA` |
| `metricMoisture` | `#00D492` |
| `metricTemperature` | `#FFB800` |
| `metricWater` | `#50A2FF` |
| `metricConductivity` | `#9D78FC` |
| `metricPh` | `#FF655F` |
| `metricRain` | `#00D3F3` |
| `statusSuccess` | bg `#0C1F16`, fg `#50D39D` |
| `statusInfo` | bg `#121B29`, fg `#78AEFF` |
| `statusWarning` | bg `#22190A`, fg `#FAC463` |
| `statusDanger` | bg `#271513`, fg `#FF8E85` |
| `statusAccent` | bg `#1B1827`, fg `#B49EFF` |

Chart grayscale dark tetap `#D4D4D4`, `#737373`, `#525252`, `#404040`, `#262626`.

## 4. Pemetaan status, prioritas, dan peran

Pemetaan berikut dipertahankan dari `badge-helpers.ts`, dengan intent diterjemahkan ke token status mobile:

| Jenis | Nilai sumber | Intent mobile | Label | Ikon default |
|---|---|---|---|---|
| Prioritas | `HIGH` | `danger` | Tinggi | Warning |
| Prioritas | `MEDIUM` | `warning` | Medium | Warning |
| Prioritas | `LOW` | `success` | Rendah | CheckCircle |
| Status alert | `OPEN` | `danger` | Baru | Warning |
| Status perangkat | `MATI`, `NONAKTIF` | `danger` | Mati, Nonaktif | Warning |
| Status alert | `PENDING` | `warning` | Pending | Warning |
| Status alert | `IN_PROGRESS` | `warning` | Sedang Dikerjakan | Warning |
| Status perangkat | `MAINTENANCE` | `warning` | Maintenance | Warning |
| Status alert | `RESOLVED` | `success` | Selesai | CheckCircle |
| Status perangkat | `BEROPERASI`, `AKTIF` | `success` | Beroperasi, Aktif | CheckCircle |
| Peran | `SUPER_ADMIN` | `accent` | Super Admin | Shield |
| Peran | `ADMIN_LOCATION` | `neutral` | Admin Lokasi | Shield |
| Nilai lain | - | `neutral` | nilai sumber | Shield |

Khusus mobile:

- `IN_PROGRESS` boleh ditampilkan, tetapi v1 tidak menyediakan aksi ack atau transisi manual ke `IN_PROGRESS`.
- Satu-satunya transisi alert dari mobile pada v1 adalah resolve dengan `resolutionNote` teks yang wajib setelah trim.
- Alert lokal yang belum terkirim harus memiliki penanda tambahan `Pending Sync`, terpisah dari status bisnis server.
- Warna tidak boleh menjadi satu-satunya pembeda; selalu tampilkan label teks.

## 5. Tipografi

Web memakai Poppins untuk sans, heading, dan mono melalui variabel `--font-poppins`. Mobile mempertahankannya sebagai satu keluarga font:

| Varian | Ukuran/tinggi baris | Berat | Penggunaan |
|---|---:|---:|---|
| `display` | 30/39 | 700 | Judul login |
| `pageTitle` | 24/32 | 700 | Judul layar utama |
| `sectionTitle` | 20/28 | 700 | Judul seksi dan nama stasiun pada appbar |
| `cardTitle` | 17/24 | 700 | Judul kartu dan item daftar |
| `body` | 15/23 | 400 | Isi utama |
| `bodyMedium` | 15/22 | 600 | Nilai singkat dan label kontrol |
| `input` | 16/24 | 500 | Teks input, search, dan tombol utama |
| `caption` | 13/20 | 500 | Metadata pendukung dengan kontras `#525252` |
| `micro` | 12/17 | 600 | Badge dan meta kecil |
| `kpiValue` | 28/32 | 800 | Angka ringkasan utama, memakai tabular numerals |

Aturan:

- Jangan gunakan username font generik lain sebagai pengganti diam-diam; Poppins dimuat eksplisit saat scaffold.
- Berat yang diperlukan: 400, 500, 600, 700, 800.
- Judul tidak dibuat uppercase hanya untuk dekorasi.
- Angka metrik memakai label satuan dan pemisah ribuan format Indonesia bila relevan.
- Font scaling sistem harus didukung tanpa memotong kontrol atau menumpuk badge.
- Kepala memakai keseimbangan wrap (`text-wrap: balance` sebagai padanan konseptual di React Native) dan teks isi memakai wrap yang menghindari kata terakhir yatim bila platform mendukungnya.
- Angka KPI, nilai KV, legenda grafik, dan nilai hero memakai tabular numerals agar angka tidak bergeser saat berubah.

## 6. Spacing, radius, dan elevasi

Web memakai ritme 4px dengan radius dasar `0.625rem` (10dp pada skala mobile):

| Kelompok | Nilai |
|---|---|
| Spacing scale | 4, 8, 12, 16, 20, 24, 32, 40, 48 |
| Padding layar | 16 |
| Jarak antar kartu | 12 |
| Jarak antar seksi | 20-24 |
| Padding kartu standar | 16 |
| Padding kartu luas | 20 |
| Radius `sm` | 6 |
| Radius `md` | 8 |
| Radius `lg` / kontrol | 10 |
| Radius `xl` / kartu | 14 |
| Radius `2xl` | 18 |
| Radius `3xl` | 22 |
| Radius `4xl` | 26 |
| Badge/pill | full |

Kartu resting state terutama dibedakan dengan border `#E5E5E5`, bukan shadow berat. Elemen melayang seperti dialog, sheet, dan menu memakai elevasi halus. State ditekan tidak boleh menggeser layout; gunakan perubahan background, border, opacity, atau transform `scale(0.99)` yang tidak mengubah posisi elemen lain.

## 7. Ikon

Gunakan satu keluarga ikon Phosphor agar bahasa visual konsisten:

| Konteks | Contoh ikon | Ukuran |
|---|---|---:|
| Badge status | Warning, CheckCircle, Shield | 12 |
| Ikon inline/metadata | Clock, Heartbeat | 16 |
| Ikon tombol | sesuai aksi | 20 |
| Navigasi/header | Dashboard, Monitoring, Alerts, Sync | 24 |

Ikon aktif pada bottom navigation memakai varian fill bila tersedia; ikon tidak aktif memakai regular. Warna ikon mengikuti warna teks kontrol, bukan warna acak per layar. Emoji tidak dipakai sebagai ikon struktural.

## 8. Komponen inti

### 8.1 Button

Variant yang dipertahankan secara konsep: `default`/`primary`, `brand`, `outline`, `secondary`, `ghost`, `destructive`, dan `link` hanya bila benar-benar berupa teks tautan.

| Varian | Latar | Teks | Border |
|---|---|---|---|
| `primary` | `primary` | `primaryForeground` | transparan |
| `brand` | `brandPressed` | `#FFFFFF` | transparan |
| `outline` | `background` | `foreground` | `border` |
| `secondary` | `muted` | `foreground` | transparan |
| `ghost` | transparan | `foreground` | transparan |
| `destructiveSoft` | `statusDangerBg` | `statusDangerFg` | danger alpha rendah |
| `link` | transparan | brand kuat/foreground | tanpa border |

Ukuran mobile:

- Tinggi utama: 52.
- Tinggi standar: 48.
- Tinggi compact: 40, hanya di dalam toolbar padat dan tetap diperluas hit area-nya menjadi minimal 48 bila berdiri sendiri.
- Icon button: area sentuh 48x48, ikon 20-24.
- Radius: 10.
- Loading: tombol nonaktif, teks digantikan spinner, lebar tombol tidak berubah.

Web memakai tinggi 32-36 untuk banyak button; ukuran tersebut tidak disalin mentah ke mobile.

### 8.2 Input dan password

- Tinggi minimal 52, radius 10, background `background`, border `input`.
- Label selalu terlihat di atas field; placeholder bukan pengganti label.
- Ikon leading memakai Phosphor EnvelopeSimple untuk email dan LockKey untuk password.
- Fokus: border brand kuat dan ring brand transparan; error: border danger, pesan `role=alert`, dan ring error.
- Pesan error field berada tepat di bawah field, bukan hanya toast.
- Remember me adalah baris sentuh minimal 48 dengan checkbox visual 24-25 dan label `Ingat saya selama 30 hari`.

### 8.3 Card, StatCard, dan Station/DeviceCard

Card dasar:

- Background `card`, border `border`, radius 14, padding 16.
- Judul kartu 16/24 semibold; deskripsi 12/18 muted.
- Header seksi dashboard/monitoring dapat memakai icon tile 36x36 radius 10 dengan latar tinted status/metrik.

StatCard:

- Icon tile di kiri atau atas, nilai KPI 24/28 bold, label 14 medium, metadata 12 muted.
- Warna ikon mengikuti status/metrik, tetapi nilai dan label tetap memakai foreground/muted.

Station/DeviceCard mengikuti pola web:

- Baris atas: nama perangkat/stasiun semibold dan lokasi muted; badge prioritas atau `Normal` di kanan.
- Baris tengah: nilai terbaru medium dan waktu dengan ikon Clock.
- Footer opsional: alert terbaru dengan ikon Heartbeat, label alert, dan tanggal format `id-ID`.
- Seluruh kartu adalah target sentuh menuju detail; pressed state tidak menggeser layout.

### 8.4 Badge dan PriorityDot

- Badge: pill full, padding horizontal 8 dan vertikal 2, ikon 12, teks 11/16 medium, maksimal satu baris dengan truncation.
- Varian warna memakai pasangan status pada bagian 3.4.
- PriorityDot: titik 8dp dengan warna solid intent; selalu ditemani label bila ruang memungkinkan.

### 8.5 Kontrol dan daftar

- SegmentedControl: kontainer `muted`, radius 10, padding 2; segmen aktif `card` dengan teks foreground, segmen tidak aktif muted.
- Filter chips/baris filter memakai tinggi sentuh 48 bila berupa tombol penuh; chip kecil visual harus tetap memiliki hit area memadai.
- AlertListItem: dot/badge prioritas, tipe alert, status badge, pesan, stasiun, waktu relatif, dan penanda Pending Sync bila ada.
- OutboxListItem: jenis pekerjaan, status antrean/retry/synced/conflict, waktu, percobaan terakhir, pesan error bila gagal permanen, dan aksi yang sah.
- SyncStatusRow: label kategori, ikon status, teks status, dan waktu sinkronisasi terakhir per kategori bila tersedia.

### 8.6 Dialog, sheet, toast, dan skeleton

- Modal/sheet: radius atas 18, handle kecil, judul 18/26 semibold, konten padding 20, tombol aksi di area bawah yang aman dari gesture bar.
- Dialog konfirmasi destruktif memakai pola danger soft dan tombol batal outline.
- Toast mobile ditempatkan di atas bottom navigation dan tidak menutupi CTA utama lama.
- Skeleton memakai blok `muted` dengan radius mengikuti komponen target; skeleton hanya untuk loading awal, data cache tetap ditampilkan bila sudah ada.

## 9. Navigasi dan pola layar

### 9.1 Bottom navigation

Empat tab utama:

1. Dashboard
2. Monitoring
3. Alerts
4. Sync

Setiap tab memakai ikon 24 dan label 11. Tab aktif memakai ikon fill dan warna brand kuat/foreground yang kontras. Badge numerik:

- Alerts: jumlah alert terbuka untuk stasiun pengguna.
- Sync: jumlah outbox yang belum terkirim.
- Badge Alerts memakai danger; badge Sync memakai warning/accent ink gelap, bukan danger, karena antrean offline adalah kondisi normal. Badge disembunyikan pada 0, dibatasi `99+`, dan nama aksesibelnya menjelaskan hitungan (mis. “Alerts, 2 open” / “Sync, 3 items not yet sent”).
- Keadaan tekan wajib terlihat dalam 80–150ms tanpa menggeser layout (background pressed dan/atau `scale(.97)`); fokus keyboard memakai outline solid brand-strong 3px dengan offset 2px, dan gap antar-tab minimal 8px agar ring fokus tidak bertabrakan.
- Label tab tidak boleh bertabrakan pada lebar 320px atau skala teks 200%. Jika “Monitoring” terpotong, kecilkan ikon/label secara terencana atau biarkan tinggi nav tumbuh; jangan memotong makna diam-diam.
- Kontrak layout React Native: pilih nav in-flow atau overlay secara eksplisit. Bila floating/overlay, inset konten bawah = tinggi nav (76) + 12 + satu sumber safe-area (`useSafeAreaInsets`), dan offset toast diturunkan dari token tinggi nav yang sama. Jangan menumpuk margin dan padding safe-area.

Profile tidak menjadi tab kelima. Akses Profile dilakukan dari aksi akun pada header dan berisi identitas user/stasiun, ganti password online, serta logout. Logout harus memperingatkan outbox yang belum terkirim.

### 9.2 Login

- Layout mobile satu kolom dengan safe area dan scroll bila keyboard muncul.
- Logo di atas, wordmark `NYAWIT`, sapaan perusahaan sebagai teks pendukung.
- Judul `Masuk ke Akun Anda`, field Email dan Password, remember me 30 hari, CTA masuk 52, serta error summary dan error per field.
- Loading memakai spinner pada tombol tanpa mengubah ukurannya.
- Jangan menambahkan tautan lupa password yang tidak berfungsi pada v1.

### 9.3 Dashboard

- Header stasiun dengan chip status koneksi dan waktu data terakhir.
- KPI ringkas dalam grid dua kolom pada lebar ponsel.
- Chart card dengan pemilih metrik dan rentang 7H/30H untuk tampilan dashboard.
- Daftar alert terbaru memakai AlertListItem ringkas.
- Bila offline, data cache tetap tampil dengan banner dan timestamp, bukan layar kosong.

#### 9.3.1 Pola referensi Dashboard (adaptasi)

Dashboard mengambil pola baca referensi finansial — identitas, satu metrik utama, aksi cepat, insight berikutnya, lalu daftar operasional — tetapi mengganti domain, bahasa, dan tokennya menjadi konteks stasiun gambut Nyawit. Urutan baca yang wajib dipertahankan:

```text
Header stasiun + freshness
→ hero kondisi stasiun
→ aksi cepat (maksimal dua aksi bernama + satu ikon)
→ kartu needs-attention
→ Latest Alerts dengan filter ringkas
→ Station Summary
→ chart evidence
→ floating bottom navigation
```

| Elemen referensi | Padanan Nyawit | Aturan |
|---|---|---|
| Avatar, sapaan, Search, Bell | Logo Nyawit, nama stasiun, chip `Offline · last 09.41`, avatar Profile | Dashboard tidak membutuhkan Search; jalan masuk utama ke peringatan adalah tab Alerts dan kartu needs-attention. |
| Label + angka pendapatan besar + delta | Label metrik, nilai besar, delta terhadap ambang | Satu metrik utama yang sama dengan alert prioritas tertinggi, misalnya Water Level 88 cm dan `8 cm above upper threshold · updated 09:41`. |
| `+ Invoice`, `Tagih`, QR hitam | `Review alert` (primer di hero), `Device A2` (sekunder), tombol ikon Sync 52x52 | Maksimal dua aksi bernama; ikon tanpa label hanya untuk Sync yang sudah dikenal dari bottom nav. |
| Kartu Asisten tagihan | Kartu `Needs attention` | Ikon tile danger, judul, bubble konteks berisi nilai/ambang/waktu, dan satu aksi outline ke bukti device. Tanpa klaim AI/asisten generik. |
| Filter `Semua`, `Telat 3`, `Minggu ini` | Chip `All`, `High 1`, `Pending Sync 1`, lalu `View all` minimal 48dp | Hitungan chip harus sama dengan isi daftar dan badge tab. |
| Baris Invoice terbuka | AlertListItem | Ikon tile kiri, judul alert, metadata device/nilai/ambang/waktu; nilai atau badge status di kanan. Jangan memadatkan tabel web. |
| Floating bottom nav | Floating bottom nav Nyawit | Inset 12, radius 24, border kuat, shadow float; tab aktif memakai pill `success-bg` dengan ikon fill dan label brand-strong. |

Komponen dan token pola ini:

- `HeroPanel`: radius 24, padding 22, gradien hijau dalam `#004D00 → #006400` untuk kondisi kritis; nilai utama 38/42, berat 800; delta 14/21. Jika tidak ada alert tinggi, hero tidak memakai gradien bahaya—gunakan permukaan netral/success sesuai status.
- `HeroActions`: grid `1fr 1fr 52px`, gap 10; aksi primer putih dengan teks `#007A00`, aksi sekunder transparan dengan border putih 45%, aksi ikon 52x52 berlatar `#111827`.
- `InsightCard`: kartu putih radius 16, padding 20; bubble konteks memakai `muted`, radius 14, padding 14/16; satu aksi outline penuh.
- `StationSummary`: empat KPI dua kolom setelah alerts; label minimal dua baris yang stabil dan nilai sejajar antarbaris.
- `ChartEvidence`: Dashboard hanya 7H/30H; 90H tetap di Monitoring. Metrik default mengikuti alert prioritas tertinggi, garis ambang diberi label, titik terakhir luring dibuat hollow dengan waktu absolut, dan `aria-label`/caption/legend/last-value terikat pada metrik dan rentang terpilih.
- State kosong: bila tidak ada yang perlu perhatian, sembunyikan `InsightCard`; bila daftar kosong, tampilkan empty state spesifik dan jalan keluar ke Monitoring/Sync.

Jangan menyalin gradien biru finansial, copy Invoice/Tagih/Asisten, tombol QR tanpa label, status bar palsu, atau urutan KPI-chart-alerts lama. Identitas visual tetap hijau brand/peat, Poppins, dan token kanonik pada bagian 3.

### 9.4 Monitoring

- Daftar perangkat memakai Station/DeviceCard.
- Detail memuat nama/lokasi, badge prioritas, pemilih metrik, KPI strip, chart, dan alert aktif.
- Rentang `Terkini`, `7H`, dan `30H` memakai raw readings; `90H` memakai agregat harian.

### 9.5 Alerts

- Header jumlah alert dan filter status/prioritas/tipe dalam kontrol yang mudah disentuh.
- Daftar memakai kartu, bukan tabel web yang dipadatkan.
- Detail memakai badge status/prioritas, pesan, metadata stasiun/perangkat/waktu, dan formulir resolve.
- `resolutionNote` wajib dan divalidasi setelah trim. Saat offline, hasilnya ditandai `Pending Sync`, bukan seolah sudah tersimpan di server.

### 9.6 Sync Center

- CTA utama `Sinkronkan` tersedia hanya saat online dan tidak ada outbox aktif yang menghalangi alur.
- Ringkasan menampilkan sinkronisasi terakhir yang berhasil, jumlah belum terkirim, dan status per kategori.
- Item gagal permanen menampilkan penyebab dan aksi abandon melalui dialog konfirmasi.
- Konflik server-menang ditampilkan sebagai state terminal dengan penjelasan, bukan sebagai error retry tanpa batas.

## 10. Grafik

Aturan visual grafik mengikuti pola web tanpa menyalin Recharts:

- Warna seri memakai token metrik kanonik dari `globals.css`.
- Tinggi area grafik ponsel sekitar 220-280.
- Grid horizontal saja, garis tipis/putus-putus dan berwarna border/muted.
- Sumbu memakai teks muted 11; hindari garis sumbu yang berat.
- Garis utama 2-2.5dp; area chart memakai gradien halus dari warna metrik ke transparan.
- Bar memiliki radius atas sekitar 8.
- Tooltip disentuh menampilkan label waktu, nilai metrik, dan jumlah pembacaan bila tersedia.
- Nilai tidak hanya disampaikan lewat warna: sertakan label metrik, satuan, legenda, atau anotasi langsung.
- Keadaan kosong menampilkan dua baris: tidak ada data untuk periode ini dan saran mengubah rentang/metrik.

Library chart native belum dipilih pada dokumen ini dan ditentukan saat scaffold aplikasi.

## 11. Keadaan antarmuka

| Keadaan | Perilaku visual |
|---|---|
| Loading awal | Skeleton sesuai struktur layar; hindari spinner layar penuh bila cache tersedia |
| Kosong | Pesan spesifik per konteks, ikon sederhana, dan langkah berikutnya yang relevan |
| Error form | Error ringkas di bawah field plus ringkasan `role=alert` bila ada |
| Error jaringan | Banner/error dengan tombol coba lagi; jangan menghapus data cache |
| Offline | Banner amber: `Mode Offline - data terakhir HH:mm` |
| Data basi | Timestamp `Diperbarui ... lalu` selalu terlihat pada dashboard/chart |
| Pending Sync | Pill atau ikon antrean pada alert/outbox; bedakan dari status server |
| Conflict | State terminal `conflict/done`, penjelasan server menang, tanpa retry tak berujung |
| Auth kedaluwarsa | Cache tetap dapat dibaca; sync berhenti dan pengguna diminta login ulang saat online |
| Akses ditolak | Pesan aman tanpa membocorkan data stasiun lain |

## 12. Aksesibilitas dan interaksi

- Target sentuh Android minimal 48x48dp, termasuk icon button dan baris checkbox.
- Urutan fokus layar pembaca mengikuti urutan visual.
- Kontrol ikon wajib memiliki label aksesibilitas; ikon dekoratif disembunyikan dari pohon aksesibilitas.
- Warna bukan satu-satunya indikator status; badge selalu berisi teks.
- Tekanan memberikan feedback dalam 80-150ms melalui perubahan visual yang tidak menggeser layout.
- Hormati reduced motion dan font scaling sistem.
- Konten di bawah header, bottom navigation, keyboard, dan gesture bar tidak boleh tertutup.
- Kontras teks normal minimal WCAG AA; token yang tidak memenuhi syarat untuk teks kecil tidak dipakai untuk body text.

## 13. Batas adaptasi web ke React Native

Dapat langsung dipakai ulang sebagai data atau aset:

- Nilai token warna setelah konversi.
- Label dan pemetaan status/prioritas.
- Metadata metrik: label, satuan, deskripsi, dan rentang domain.
- Logo dari `public/Images/Logo_HD.png` bila disalin saat scaffold.

Harus diimplementasikan ulang secara konseptual:

- Kelas Tailwind, CSS variables, pseudo-state web, dan animasi CSS.
- Primitive Radix/shadcn menjadi komponen React Native.
- Tabel HTML menjadi kartu/list item.
- Recharts menjadi library grafik native atau SVG React Native.
- Leaflet menjadi solusi peta mobile pada fase lanjutan bila diperlukan.
- Sonner menjadi toast/snackbar mobile.
- Next.js Link/Image/Font/navigation dan pola server-component.
- Hook breakpoint berbasis `window` diganti pengukuran dimensi React Native.

Tidak boleh disalin mentah:

- Warna hard-coded pada `soil-metrics.ts` untuk chart.
- Tinggi button web 32-36 sebagai target sentuh mobile.
- Panel branding desktop/laptop mockup pada login mobile.
- Pola hover-only tanpa padanan tekan yang jelas.
- Deklarasi ikon `lucide` pada konfigurasi shadcn karena kode aktual memakai Phosphor.

## 14. Checklist implementasi

- [ ] Buat token TypeScript dari palette light pada dokumen ini; dark disiapkan sebagai mapping terpisah dan divalidasi kemudian.
- [ ] Muat Poppins 400/500/600/700/800 dan definisikan varian teks pada bagian 5.
- [ ] Terapkan spacing 4dp, radius kartu 14, kontrol 10, dan target sentuh 48dp.
- [ ] Implementasikan Button, Input, Card, Station/DeviceCard, StatusBadge, SegmentedControl, ChartCard, AlertListItem, OutboxListItem, banner, skeleton, empty, dan dialog/sheet.
- [ ] Terapkan bottom navigation Dashboard, Monitoring, Alerts, Sync dengan badge alerts/outbox.
- [ ] Pastikan seluruh status memakai label teks dan ikon, bukan warna saja.
- [ ] Uji kontras, font scaling, reduced motion, keyboard, safe area, dan layar Android fisik pada data cache offline.
- [ ] Pilih library ikon/grafik/font saat scaffold; jangan mengubah token hanya karena perbedaan library.

## 15. Referensi sumber

- `D:\School\Project\Soil_Monitoring_System\apps\src\app\globals.css`
- `D:\School\Project\Soil_Monitoring_System\apps\src\lib\badge-helpers.ts`
- `D:\School\Project\Soil_Monitoring_System\apps\src\components\ui\status-badge.tsx`
- `D:\School\Project\Soil_Monitoring_System\apps\src\components\ui\button.tsx`
- `D:\School\Project\Soil_Monitoring_System\apps\src\app\dashboard\monitoring\soil-monitoring\_components\soil-metrics.ts`
- `D:\School\Project\Soil_Monitoring_System\apps\src\app\dashboard\monitoring\soil-monitoring\_components\station-card.tsx`
- `D:\School\Project\Soil_Monitoring_System\apps\src\app\auth\login\_components\login-credentials-form.tsx`
- `D:\School\Project\Soil_Monitoring_System\apps\public\Images\Logo_HD.png`
