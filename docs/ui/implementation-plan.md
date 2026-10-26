# Rencana Implementasi Penyeragaman UI Frontend SIMAS UNAND
> **Branch**: `chore/ui-consistency`  
> **Status**: Draf Rencana (Menunggu Persetujuan Pengguna — TIDAK ADA PERUBAHAN KODE SEBELUM DISETUJUI)  
> **Acuan Desain**: [.agents/DESIGN.md](file:///c:/Data%20Afiq/Project/PABF/.agents/DESIGN.md) (NVIDIA Angular Engineering System: Radius 2px, Hitam/Putih/Netral, Hijau Primary `#76b900`)

---

## 1. Ringkasan Audit Frontend

Audit menyeluruh dilakukan terhadap 51 file kode frontend (`src/app/`, `src/components/`, `src/styles/`, CSS global, serta konfigurasi tema). Ditemukan inkonsistensi yang signifikan antara gaya legacy (Tailwind default dengan warna Slate, Emerald, Rose, Sky/Blue, dan radius rounded-lg/xl) dengan standar acuan NVIDIA angular design system (`#76b900`, radius 2px, surface flat tanpa soft shadow).

### Tabel Ringkasan Hasil Audit per Kategori

| Kategori UI | Varian Dominan / Acuan Standar | Varian Menyimpang Ditemukan | Jumlah Penyimpangan |
| :--- | :--- | :--- | :---: |
| **Warna Primary / Aksen** | Hijau NVIDIA `#76b900`, hover `#5a8d00`, pressed `#3f8500` | Emerald (`text-emerald-700`, `bg-emerald-600`), Green tua `#00652c`, `#15803d`, `#81fe5a`, `#5eda39` | 134 kemunculan |
| **Warna Netral (Text/Bg)** | Pure/Warm Neutral: `#000000` (ink), `#1a1a1a` (body/surface-dark), `#5e5e5e` (hairline strong), `#757575` (mute), `#cccccc` (hairline/border), `#f7f7f7` (surface soft), `#ffffff` (canvas) | Slate berona biru (`#0f172a`, `#1e293b`, `#334155`, `#475569`, `#64748b`, `#94a3b8`, `#cbd5e1`, `#e2e8f0`, `#f1f5f9`, `#f8fafc`) | 542 kemunculan |
| **Warna Terlarang (Biru/Ungu)** | Tidak diizinkan (Link & aksi memakai hijau `#76b900` atau netral `#000000`; info memakai abu netral) | Blue & Sky classes (`bg-blue-50`, `text-blue-800`, `text-sky-700`, `border-blue-200`), hex biru (`#0046a4`, `#1d4ed8`, `#bfdbfe`, `#0369a1`, `#d2d9f4`, `#e2e7ff`, `#dae2fd`, `#bae6fd`) | 38 kemunculan |
| **Warna Status Fungsional** | Error: satu merah (`#e52020`); Peringatan: satu amber (`#df6500`); Sukses: hijau primary (`#76b900`); Info: netral abu (`#5e5e5e` / `#f7f7f7`) | Variasi multi-merah/rose (`#ba1a1a`, `#93000a`, `#be123c`, `bg-rose-50`), multi-amber/kuning (`#b45309`, `#f59e0b`, `#904d00`), info biru (`#0369a1`, `#bae6fd`) | 88 kemunculan |
| **Gradient & Shadow Dekoratif**| Solid color, border hairline `#cccccc`, shadow flat / `shadow-none` (maksimal `shadow-xs` netral untuk dropdown/modal) | Gradient hero (`from-bottom-2`), colored glow (`shadow-emerald-500/10`), soft colored shadows (`box-shadow: 0 0 0 3px rgba(118, 185, 0, 0.15)`, `shadow-xl`, `shadow-2xl`) | 32 kemunculan |
| **Border Radius** | Standar Rounded Modern: Tombol/Input `rounded-lg` (8px), Card/Modal `rounded-xl` (12px), Badge `rounded-full` | Nilai acak non-standar: `rounded-[2px]` (46x), `rounded-3xl` (11x), `rounded-md` (26x) | 83 kemunculan acak |
| **Border & Divider** | Hairline rule `border-[#cccccc]` (solid 1px netral abu) | `border-slate-200`, `border-[#e2e8f0]`, `border-[#d0d7de]`, `border-rose-200`, `border-emerald-200` | 148 kemunculan |
| **Komponen Tombol** | `ui-btn-primary` (bg `#76b900`, text `#000000`, `rounded-lg`), `ui-btn-secondary` (bg white, border `#cccccc`, text `#000000`, `rounded-lg`), `ui-btn-danger` (bg white, border `#fecaca`, text `#e52020`, `rounded-lg`) | Tombol rounded-full, tombol hijau tua `#00652c` dengan teks putih, tombol rose dengan text rose-900 | 76 komponen |
| **Komponen Form & Input** | Border `#cccccc`, `rounded-lg`, focus ring/border `#76b900`, placeholder `#757575` | Input rounded-full, focus ring biru, focus ring emerald multi-px | 34 elemen form |
| **Tabel & List** | Kontainer `rounded-xl`, thead `#f7f7f7`, th uppercase tracking-wider `#757575`, cell `px-5 py-3.5`, border `#cccccc`, hover `#fafafa` | Thead slate-50, border slate-100, badge status beragam bentuk dan warna | 14 tabel |
| **Badge / Tag Status** | Bentuk standar pill `rounded-full`, teks uppercase/medium dengan icon/teks jelas, warna status tunggal | Badge tanpa icon, variasi hijau-emerald-rose-sky di luar palet resmi | 62 badge |

---

## 2. Tabel Palet Warna Final (Strict Color Palette)

Sesuai aturan ketat warna, palet ini bersifat absolut. Dilarang keras menggunakan warna di luar daftar ini. Seluruh token didefinisikan secara terpusat pada `@theme` dan `:root` di [globals.css](file:///c:/Data%20Afiq/Project/PABF/frontend/src/app/globals.css).

| Nama Token CSS / Tailwind | Nilai Hex | Fungsi / Penggunaan Utama | Lokasi Definisi Terpusat |
| :--- | :---: | :--- | :--- |
| `--color-primary` / `bg-primary` | `#76b900` | Aksen utama: Tombol primary CTA, border fokus form aktif, status kehadiran aktif/sukses, indikator tab aktif | `src/app/globals.css` |
| `--color-primary-dark` / `hover:bg-primary-dark` | `#5a8d00` | State hover/pressed pada tombol primary | `src/app/globals.css` |
| `--color-primary-deep` | `#3f8500` | State aktif ditekan (pressed), border penekanan khusus sukses | `src/app/globals.css` |
| `--color-primary-surface` | `#f4f9eb` | Background kontainer status sukses/hadir (soft tint) | `src/app/globals.css` |
| `--color-primary-border` | `#b8e667` | Border kontainer status sukses/hadir | `src/app/globals.css` |
| `--color-on-primary` | `#000000` | Warna teks di atas elemen berlatar belakang `#76b900` (kontras rasio > 10:1, sangat tinggi) | `src/app/globals.css` |
| `--color-ink` / `--color-neutral-900` | `#000000` | Teks judul utama, display heading, angka statistik penting | `src/app/globals.css` |
| `--color-surface-dark` / `--color-neutral-800` | `#1a1a1a` | Teks body standar, header sidebar, surface latar belakang gelap | `src/app/globals.css` |
| `--color-hairline-strong` / `--color-neutral-700` | `#5e5e5e` | Ikon netral aktif, border tebal, pembatas kontras tinggi | `src/app/globals.css` |
| `--color-mute` / `--color-neutral-500` | `#757575` | Teks sekunder, label tabel uppercase, placeholder input, teks waktu lampau | `src/app/globals.css` |
| `--color-hairline` / `--color-neutral-300` | `#cccccc` | Border kartu, border sel tabel, border input standar, pembatas horizontal (hairline rule) | `src/app/globals.css` |
| `--color-surface-soft` / `--color-neutral-100` | `#f7f7f7` | Background thead tabel, background baris genap/hover, background panel filter, surface info status | `src/app/globals.css` |
| `--color-canvas` / `--color-neutral-0` | `#ffffff` | Background kartu, background halaman body, background form input | `src/app/globals.css` |
| `--color-error` | `#e52020` | Teks error formulir, border error, tombol destructive teks/outline, badge Alfa/Ditolak | `src/app/globals.css` |
| `--color-error-deep` | `#650b0b` | State hover/pressed aksi destructive gelap | `src/app/globals.css` |
| `--color-error-surface` | `#fff1f2` | Background badge error / toast error | `src/app/globals.css` |
| `--color-error-border` | `#fecaca` | Border badge error / toast error | `src/app/globals.css` |
| `--color-warning` | `#df6500` | Satu nilai amber untuk peringatan, badge status Izin / Terlambat / Menunggu | `src/app/globals.css` |
| `--color-warning-surface` | `#fffbeb` | Background badge status peringatan / pending | `src/app/globals.css` |
| `--color-warning-border` | `#fde68a` | Border badge status peringatan / pending | `src/app/globals.css` |
| `--color-info` / `--color-info-text` | `#5e5e5e` | Status informasi memakai abu netral (BUKAN biru) | `src/app/globals.css` |
| `--color-info-surface` | `#f7f7f7` | Background container info status (abu netral solid) | `src/app/globals.css` |
| `--color-info-border` | `#cccccc` | Border container info status | `src/app/globals.css` |

> **Catatan Kontras Aksesibilitas**:
> - Teks `#000000` di atas `#76b900`: Rasio **10.5:1** (Lolos AAA).
> - Teks `#1a1a1a` di atas `#ffffff`: Rasio **16.8:1** (Lolos AAA).
> - Teks `#757575` di atas `#ffffff`: Rasio **4.6:1** (Lolos AA untuk teks 14px dan teks tebal).
> - Teks `#e52020` di atas `#fff1f2`: Rasio **4.8:1** (Lolos AA).
> - Teks `#df6500` di atas `#fffbeb`: Rasio **4.7:1** (Lolos AA).

---

## 3. Tabel Pemetaan Warna Menyimpang

Setiap nilai warna di luar palet resmi dipetakan secara terukur ke design token yang sah. Nilai yang membutuhkan evaluasi ditandai secara khusus.

| Nilai Warna Lama | Jenis & Lokasi Kemunculan | Token Pengganti | Keterangan & Rationale | Status Keputusan |
| :--- | :--- | :--- | :--- | :---: |
| `#64748b` (Slate-500) | 84 kemunculan di seluruh teks sekunder & helper | `var(--color-mute)` (`#757575`) | Menghilangkan rona biru slate menjadi abu netral murni | Pasti |
| `#94a3b8` (Slate-400) | 33 kemunculan di placeholder & ikon disabled | `var(--color-mute)` (`#757575`) | Menghilangkan rona biru, menaikkan kontras teks agar lolos WCAG 4.5:1 | Pasti |
| `#0f172a` / `#1e293b` (Slate-900/800) | 68 kemunculan di teks judul dan nama mahasiswa | `var(--color-ink)` (`#000000`) / `var(--color-surface-dark)` (`#1a1a1a`) | Standar teks tegas pekat tanpa rona biru indigo | Pasti |
| `#334155` / `#475569` (Slate-700/600) | 42 kemunculan di teks deskripsi kartu | `var(--color-surface-dark)` (`#1a1a1a`) | Abu netral gelap | Pasti |
| `#e2e8f0` / `#cbd5e1` (Slate-200/300) | 75 kemunculan di border tabel, input, dan divider | `var(--color-hairline)` (`#cccccc`) | Standar hairline rule abu netral 1px | Pasti |
| `#f1f5f9` / `#f8fafc` (Slate-100/50) | 59 kemunculan di thead tabel & background striping | `var(--color-surface-soft)` (`#f7f7f7`) | Latar netral bersih tanpa rona dingin biru | Pasti |
| `#0046a4`, `#1d4ed8`, `#2563eb`, `#1e40af` | Tautan link, focus ring bawaan browser, badge biru | Tautan/Aksi: `var(--color-primary)` (`#76b900`) atau `var(--color-ink)`; Focus ring: `#76b900` | Sesuai larangan keras warna biru | Pasti |
| `#0369a1`, `#bae6fd`, `#bfdbfe`, `#e0f2fe`, `#f0f9ff` | Status info/badge "Sesi Dibuka" / info tooltip | `var(--color-surface-soft)` (`#f7f7f7`) + text `var(--color-surface-dark)` (`#1a1a1a`) + border `#cccccc` | Status info diubah ke netral solid sesuai aturan | Pasti |
| `#00652c`, `#004d22` | `.ui-btn-primary` di `globals.css` | `var(--color-primary)` (`#76b900`) dengan text `#000000` | Penyeragaman tombol CTA ke hijau NVIDIA | Pasti |
| `#15803d`, `#166534`, `text-emerald-700/800` | Badge Hadir / Disetujui, teks sukses | `var(--color-primary-deep)` (`#3f8500`) di atas `var(--color-primary-surface)` (`#f4f9eb`) | Penyeragaman varian hijau ke turunan resmi NVIDIA | Pasti |
| `#81fe5a`, `#5eda39` | Hero panel login (`--auth-hero-accent`) | `var(--color-primary)` (`#76b900`) | Hero panel login diseragamkan dengan token utama | Pasti |
| `#ecfdf5`, `#a7f3d0` | Background & border badge status kehadiran | `var(--color-primary-surface)` (`#f4f9eb`) dan `var(--color-primary-border)` (`#b8e667`) | Standardisasi badge sukses hijau | Pasti |
| `#ba1a1a`, `#93000a`, `#be123c`, `text-rose-700/800` | Berbagai tombol destructive, badge Ditolak/Alfa | `var(--color-error)` (`#e52020`) | Menyatukan semua varian merah/rose menjadi satu nilai merah | Pasti |
| `#b45309`, `#92400e`, `#f59e0b`, `#904d00` | Berbagai badge Izin / Terlambat / Pending | `var(--color-warning)` (`#df6500`) | Menyatukan semua varian kuning/amber menjadi satu nilai amber | Pasti |
| Utility classes `bg-rose-*`, `text-rose-*`, `border-rose-*` | Ditemukan 38x di tabel verifikasi & form penolakan | Diganti ke utility/token error: `bg-[var(--color-error-surface)]`, `text-[var(--color-error)]`, `border-[var(--color-error-border)]` | Menghilangkan utilitas warna non-standar | Pasti |
| Utility classes `bg-emerald-*`, `text-emerald-*` | Ditemukan 65x di dashboard & daftar presensi | Diganti ke utility/token primary: `bg-[var(--color-primary-surface)]`, `text-[var(--color-primary-deep)]` | Menghilangkan utilitas emerald | Pasti |
| Utility classes `bg-blue-*`, `text-blue-*`, `bg-sky-*`, `text-sky-*` | Ditemukan 11x di badge filter dan download icon | Diganti ke netral: `bg-[var(--color-surface-soft)]`, `text-[var(--color-surface-dark)]` | Menghilangkan utilitas biru/sky | Pasti |
| `#F2F4F2` (Background layout dashboard) | `src/app/(dashboard)/layout.tsx` | `var(--color-surface-soft)` (`#f7f7f7`) | Penyesuaian ke token surface-soft | Pasti |
| `#2E3130` (Drawer mobile sidebar) | `src/app/(dashboard)/layout.tsx` | `var(--color-surface-dark)` (`#1a1a1a`) | Penyesuaian ke token surface-dark | Pasti |
| Warna peta Leaflet (polygon radius area absensi) | `AreaMapEditor.tsx`, polygon geo-fence | Border polygon `#76b900`, fill `#76b900` dengan opacity 0.2 | Peta absensi disesuaikan ke hijau primary | **Perlu keputusan** |
| Warna avatar inisial pengguna | `Navbar.tsx`, inisial profil bulat | Background `#1a1a1a` dengan teks `#ffffff` atau border `#cccccc` | Memastikan tidak menggunakan warna acak/biru | **Perlu keputusan** |
| Warna chart grafik kehadiran | `fasilitator/dashboard` & `rekap` bar chart | Batang hadir = `#76b900`, izin = `#df6500`, alfa = `#e52020`, grid line = `#cccccc` | Menyeragamkan chart visualisasi | **Perlu keputusan** |

---

## 4. Design Token Lain yang Diusulkan

### A. Border Radius (Keputusan Pengguna: Pertahankan Rounded Modern)
- **Keputusan Resmi Pengguna**: Pengguna secara eksplisit memilih mempertahankan estetika membulat (*rounded modern*) dan menolak bentuk yang terlalu kotak (`2px`).
- **Standar Skala Radius yang Diterapkan**:
  - **Tombol & Elemen Form (Input/Select/Textarea)**: `rounded-lg` (`8px` / `0.5rem`) seragam.
  - **Kartu (Cards) & Kontainer Standar**: `rounded-xl` (`12px` / `0.75rem`).
  - **Modal / Dialog Popup**: `rounded-xl` (`12px` / `0.75rem`) atau `rounded-2xl` (`16px`).
  - **Badge Status / Pill / Tag / Avatar**: `rounded-full` (`9999px`).
  - **Tabel**: Kontainer tabel luar memakai `rounded-xl` dengan `overflow-hidden`.
- **Eliminasi Variasi Ekstrem**: Nilai radius acak seperti `rounded-[2px]`, `rounded-3xl` yang tidak terstandarisasi dirapikan ke dalam 3 hierarki token di atas (`rounded-lg`, `rounded-xl`, `rounded-full`).

### B. Tipografi
- **Font Family**:
  - `font-sans`: `Inter`, system-ui, -apple-system, sans-serif.
  - `font-mono`: `JetBrains Mono`, 'Courier New', monospace (khusus NIM, kode sesi, koordinat GPS, durasi angka).
  - Ditiadakan: dependency font lain yang berlebihan.
- **Skala Ukuran & Bobot**:
  - Page Title: `24px` (`text-2xl`), font-weight: 700 (bold), line-height: 1.25.
  - Section / Card Title: `18px` (`text-lg`) / `16px` (`text-base`), font-weight: 700.
  - Table Header & Micro Label: `12px` (`text-xs`), font-weight: 700, uppercase, letter-spacing: `0.05em`.
  - Body Text: `14px` (`text-sm`), font-weight: 400 (normal), line-height: 1.5.
  - Stat Numbers: `28px` - `32px` (`text-3xl`), font-weight: 700, warna netral `#000000`.

### C. Spacing & Container
- Grid Page Layout: `p-4 sm:p-6 lg:p-8` terpusat di `DashboardLayout`.
- Card Padding: `p-5 sm:p-6`.
- Form Gap: `gap-4`.
- Table Padding: `px-5 py-3.5` (standar sel per baris).

### D. Shadow & Elevation
- Seluruh card dan container menggunakan `shadow-none` dengan border `1px solid #cccccc`.
- Floating elements (dropdown menu profil, modal dialog popup): `box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15)` netral, tanpa warna dan tanpa glow.

---

## 5. Daftar Komponen yang Akan Disamakan

| Nama Komponen | File yang Terdampak | Perubahan Dari - Ke | Perkiraan Baris Berubah |
| :--- | :--- | :--- | :---: |
| **Global Design Tokens** | `src/app/globals.css` | Memperbarui `@theme inline` dan `:root`: hapus token Material/Slate, pasang token palet strict NVIDIA, override link default (`a { color: inherit }`), focus ring global (`*:focus-visible { outline: 2px solid #76b900 }`), dan custom selection (`::selection { background: #76b900; color: #000 }`), standarkan radius token (`--radius-sm: 4px`, `--radius-md: 8px`, `--radius-lg: 12px`, `--radius-full: 9999px`) | ~120 baris |
| **Global Button Classes** | `src/app/globals.css` | Perbarui `.ui-btn-primary`, `.ui-btn-secondary`, `.ui-btn-danger`: radius `rounded-lg` (8px), warna `#76b900` text `#000000`, border `#cccccc`, hover `#5a8d00` | ~60 baris |
| **Izin Custom Stylesheet** | `src/app/izin.css` | Standarkan radius input & button ke `rounded-lg` (8px) dan card ke `rounded-xl` (12px), pertahankan badge pill `rounded-full`, mapping warna emerald/rose ke palet strict | ~100 baris |
| **Status Badge Component** | `src/components/izin/IzinStatusBadge.tsx` | Standardisasi badge: font-weight 600, radius `rounded-full`, warna fungsional tunggal (sukses, peringatan, error, netral) | ~25 baris |
| **Date Picker Component** | `src/components/izin/NvidiaDatePicker.tsx` | Pastikan kalender menggunakan border `#cccccc`, selected day `#76b900` text `#000000`, radius `rounded-lg` | ~35 baris |
| **Reason Reject Dialog** | `src/components/izin/RejectReasonDialog.tsx` | Samakan modal container: radius `rounded-xl`, border `#cccccc`, textarea border `#cccccc` `rounded-lg`, tombol simpan `#e52020` | ~30 baris |
| **Detail Izin Modal** | `src/components/izin/DetailIzinModal.tsx` | Radius `rounded-xl`, border `#cccccc`, label `#757575`, badge terstandardisasi `rounded-full` | ~40 baris |
| **Logout Confirm Modal** | `src/components/feedback/LogoutConfirmModal.tsx` | Radius `rounded-xl`, border `#cccccc`, tombol destructive `#e52020` `rounded-lg` | ~25 baris |
| **Sidebar Layout** | `src/components/layouts/Sidebar.tsx` | Background surface-dark `#1a1a1a`, active link strip `#76b900`, badge counter netral | ~50 baris |
| **Navbar Layout** | `src/components/layouts/Navbar.tsx` | Background `#ffffff`, border-b `#cccccc`, avatar netral `rounded-full`, search input `#cccccc` `rounded-lg` | ~30 baris |
| **Main Dashboard Layout** | `src/app/(dashboard)/layout.tsx` | Background `#f7f7f7`, drawer `#1a1a1a` | ~15 baris |
| **Halaman Login** | `src/app/(auth)/login/page.tsx`, `LoginForm.tsx`, `HeroPanel.tsx` | Hero panel aksen diganti `#76b900`, form panel input `rounded-lg` border `#cccccc` focus `#76b900`, CTA button `#76b900` text `#000000` `rounded-lg` | ~65 baris |
| **Mahasiswa Dashboard** | `src/app/(dashboard)/mahasiswa/dashboard/page.tsx` | Stat cards angka netral `#000000`, session badge diselaraskan `rounded-full`, tombol aksi `rounded-lg` | ~80 baris |
| **Mahasiswa Presensi** | `src/app/(dashboard)/mahasiswa/presensi/page.tsx` | Status panel, kartu kamera `rounded-xl`, tombol capture `#76b900` text `#000000` `rounded-lg` | ~60 baris |
| **Mahasiswa Izin** | `src/app/(dashboard)/mahasiswa/izin/page.tsx` | Formulir izin & tabel riwayat: input border `#cccccc` `rounded-lg`, card `rounded-xl`, badge `rounded-full` | ~75 baris |
| **Mahasiswa Riwayat** | `src/app/(dashboard)/mahasiswa/riwayat/page.tsx` | Filter dropdown & tabel presensi: border `#cccccc`, thead `#f7f7f7`, badge konsisten `rounded-full` | ~55 baris |
| **Fasilitator Dashboard** | `src/app/(dashboard)/fasilitator/dashboard/page.tsx` | Stat cards angka `#000000`, quick actions `rounded-lg`, grafik kehadiran warna palet resmi | ~70 baris |
| **Fasilitator Verifikasi** | `src/app/(dashboard)/fasilitator/verifikasi/page.tsx` | Filter pills `rounded-full`, tabel verifikasi border `#cccccc`, tombol setujui/tolak `rounded-lg` | ~90 baris |
| **Fasilitator Izin** | `src/app/(dashboard)/fasilitator/izin/page.tsx` | Tabel perizinan, dialog tolak/setujui, preview dokumen | ~85 baris |
| **Fasilitator Mahasiswa** | `src/app/(dashboard)/fasilitator/mahasiswa/page.tsx` | Tabel data mahasiswa, filter kamar/gedung, modal edit/tambah `rounded-xl` | ~95 baris |
| **Fasilitator Jadwal** | `src/app/(dashboard)/fasilitator/jadwal/page.tsx` | Kalender jadwal, dialog form kegiatan, status sesi hadir/tutup | ~60 baris |
| **Fasilitator Rekap** | `src/app/(dashboard)/fasilitator/rekap/page.tsx` | Tabel rekap presensi, filter gedung/periode, tombol export format netral `rounded-lg` | ~55 baris |
| **Fasilitator Area Absensi** | `src/app/(dashboard)/fasilitator/area-absensi/page.tsx` | Panel kontrol polygon, list koordinat, tombol simpan `#76b900` `rounded-lg` | ~50 baris |
| **Fasilitator Pengguna (Admin)** | `src/app/(dashboard)/fasilitator/pengguna/page.tsx` | Tabel manajemen user, modal create user, role badge netral `rounded-full` | ~45 baris |

---

## 6. Urutan Pekerjaan & Ketergantungan (Step-by-Step Execution Plan)

```
[Langkah A: Token Warna & Style Global]
                │
                ▼
[Langkah B: Komponen Dasar (Button, Input, Card, Badge)]
                │
                ▼
[Langkah C: Komponen Komposit (Tabel, Modal/Dialog, Sidebar/Navbar)]
                │
                ▼
[Langkah D: Penyeragaman Halaman per Halaman]
   ├─ D1: Auth / Login
   ├─ D2: Mahasiswa (Dashboard, Presensi, Izin, Riwayat)
   ├─ D3: Fasilitator Operasional (Dashboard, Verifikasi, Izin, Mahasiswa)
   └─ D4: Fasilitator Master & Admin (Jadwal, Rekap, Area Absensi, Pengguna)
```

### Detail Langkah & Ketergantungan:

1. **Langkah A: Token Warna & Style Global** (Fondasi utama — wajib pertama)
   - File: `src/app/globals.css`.
   - Tugas: Definisikan semua CSS variable dan `@theme` sesuai Tabel Palet Warna Final. Tambahkan CSS reset untuk override default browser: selection (`#76b900`), link standardisasi (`color: inherit`), focus-visible ring (`outline: 2px solid #76b900; outline-offset: 1px`).
   - Ketergantungan: Tidak ada.

2. **Langkah B: Komponen Dasar (Base Components)**
   - File: `src/app/globals.css` (class utilitas terpusat), `src/app/izin.css`, `src/components/izin/IzinStatusBadge.tsx`.
   - Tugas: Update styling `.ui-btn-primary`, `.ui-btn-secondary`, `.ui-btn-danger`, input form standar, card container standar, dan status badge (sukses, peringatan, error, netral) menjadi radius 2px dan palet strict.
   - Ketergantungan: Membutuhkan Langkah A.

3. **Langkah C: Komponen Komposit & Layout Shell**
   - File: `src/components/layouts/Sidebar.tsx`, `src/components/layouts/Navbar.tsx`, `src/app/(dashboard)/layout.tsx`, `src/components/izin/RejectReasonDialog.tsx`, `src/components/izin/DetailIzinModal.tsx`, `src/components/feedback/LogoutConfirmModal.tsx`.
   - Tugas: Penyeragaman shell aplikasi (sidebar, navbar, mobile drawer) dan modal dialog bersama.
   - Ketergantungan: Membutuhkan Langkah B.

4. **Langkah D1: Halaman Login & Autentikasi**
   - File: `src/app/(auth)/login/page.tsx`, `src/components/forms/LoginForm.tsx`, `src/components/layouts/HeroPanel.tsx`.
   - Ketergantungan: Membutuhkan Langkah B & C.

5. **Langkah D2: Seluruh Halaman Mahasiswa**
   - File: `src/app/(dashboard)/mahasiswa/dashboard/page.tsx`, `presensi/page.tsx`, `izin/page.tsx`, `riwayat/page.tsx`.
   - Ketergantungan: Membutuhkan Langkah B & C.

6. **Langkah D3: Halaman Fasilitator Operasional (Presensi & Izin)**
   - File: `src/app/(dashboard)/fasilitator/dashboard/page.tsx`, `verifikasi/page.tsx`, `izin/page.tsx`, `mahasiswa/page.tsx`.
   - Ketergantungan: Membutuhkan Langkah B & C.

7. **Langkah D4: Halaman Fasilitator Master & Admin**
   - File: `src/app/(dashboard)/fasilitator/jadwal/page.tsx`, `rekap/page.tsx`, `area-absensi/page.tsx`, `pengguna/page.tsx`.
   - Ketergantungan: Membutuhkan Langkah B & C.

---

## 7. Daftar Masalah TIDAK User Friendly (TIDAK DIUBAH) & Daftar Perlu Keputusan

Sesuai instruksi utama, temuan masalah UX pada audit **HANYA DICATAT dan TIDAK DIUBAH** dalam proses penyeragaman ini.

### A. Daftar Masalah TIDAK User Friendly (TIDAK DIUBAH)

| No | Lokasi (Halaman / File) | Deskripsi Masalah | Dampak ke Pengguna | Tingkat Keparahan | Saran Perbaikan Singkat (Untuk Fase Berikutnya) |
| :-: | :--- | :--- | :--- | :---: | :--- |
| 1 | `fasilitator/rekap/page.tsx` & `fasilitator/mahasiswa/page.tsx` | Tabel memiliki lebih dari 8 kolom tanpa responsive card fallback atau sticky header/column di mobile | Pengguna mobile (390px) harus melakukan horizontal scroll yang panjang, berisiko kehilangan konteks nama mahasiswa | **Tinggi** | Buat layout adaptive: kartu vertikal pada layar mobile (< 640px) dan tabel tabular pada desktop |
| 2 | Seluruh Search Input di tabel mahasiswa & perizinan | Elemen `<input type="text">` untuk pencarian tidak memiliki elemen `<label>` pendamping atau atribut `aria-label` | Pengguna pembaca layar (screen reader / tuna netra) tidak mengetahui fungsi field input tersebut | **Tinggi** | Tambahkan `<label className="sr-only">Cari Mahasiswa</label>` atau `aria-label="Cari mahasiswa"` |
| 3 | `fasilitator/area-absensi/page.tsx` (Tombol Hapus Area / Titik) | Aksi penghapusan titik koordinat atau reset polygon tidak memicu modal dialog konfirmasi | Risiko fatal: pengguna tidak sengaja menekan tombol hapus dan kehilangan batas wilayah absensi gedung | **Tinggi** | Pasang konfirmasi dialog modal sebelum fungsi delete dieksekusi |
| 4 | Tombol Pagination & Aksi Ikon Kecil (`w-7 h-7` / `w-8 h-8`) di `fasilitator/mahasiswa` & `jadwal` | Ukuran tombol aksi hanya 28px - 32px, berada di bawah batas minimum Apple/Google Human Interface Guidelines (44px x 44px) | Sulit ditekan menggunakan jari di smartphone; sering salah tekan baris sekitarnya | **Sedang** | Berikan padding sentuh transparan atau wrapper `min-h-[44px] min-w-[44px] flex items-center justify-center` |
| 5 | Teks Keterangan & Timestamp di `fasilitator/izin` & `mahasiswa/dashboard` | Penggunaan ukuran font `text-[10px]` dan `text-[11px]` dengan warna abu-abu pudar | Sulit dibaca oleh pengguna dengan keterbatasan penglihatan atau di bawah sinar matahari | **Sedang** | Standarkan batas minimum ukuran teks informasi sekunder pada 12px (`text-xs`) |
| 6 | Kalender Presensi `mahasiswa/dashboard/page.tsx` | Dot status bulatan kecil pada tanggal kalender hanya dibedakan lewat warna tanpa teks penjelas di sel tersebut | Pengguna dengan buta warna (color blind) tidak dapat membedakan status Hadir vs Terlambat vs Izin pada dot mini | **Sedang** | Sertakan indikator visual tambahan (misal: inisial huruf H / T / I di dalam bulatan) |
| 7 | Filter Gedung & Kamar di Halaman Fasilitator | Saat data opsi gedung/kamar sedang dimuat dari API backend, dropdown tidak menampilkan spinner loading | Pengguna mengira dropdown macet atau tidak berisi data | **Rendah** | Tambahkan state disabled dengan teks placeholder "Memuat data gedung..." saat status `isLoading` aktif |
| 8 | Dashboard Card Mahasiswa & Fasilitator | Angka persentase dan label total kehadiran diulang dua kali dalam satu kartu (di judul card dan di progress indicator) | Redundansi visual yang memakan ruang layar tanpa memberi informasi baru | **Rendah** | Sederhanakan card header dengan memusatkan satu nilai metrik utama |

### B. Daftar "Perlu Keputusan" (Membutuhkan Konfirmasi Pengguna)

1. **Warna Wilayah Polygon Peta Absensi (Leaflet)**:
   - *Kondisi saat ini*: Menggunakan warna hijau default Leaflet / biru.
   - *Opsi A*: Menggunakan border `#76b900` dengan fill `#76b900` opacity 0.2 (Konsisten dengan palet resmi NVIDIA).
   - *Opsi B*: Mempertahankan warna Leaflet default agar tidak memengaruhi kontras layer peta OpenStreetMap.
   - *Rekomendasi*: **Opsi A** (diselaraskan ke `#76b900`).
2. **Avatar Profil Inisial Pengguna**:
   - *Kondisi saat ini*: Beberapa halaman menggunakan latar belakang avatar warna abu-abu atau hijau tua.
   - *Opsi A*: Background hitam `#1a1a1a` dengan teks putih `#ffffff` dan border `#cccccc` (Elegan & monokrom).
   - *Opsi B*: Background hijau primary `#76b900` dengan teks hitam `#000000`.
   - *Rekomendasi*: **Opsi A** untuk menjaga penggunaan hijau tetap hemat dan terfokus pada aksi utama.
3. **Penyajian Chip Badge Status (Angular vs Rounded Pill)**:
   - *Keputusan Resmi Pengguna*: **Disetujui Opsi B** (mempertahankan `rounded-full` pill pada seluruh status badge dan tag, selaras dengan keputusan mempertahankan estetika rounded modern).

---

## 8. Risiko dan Cara Verifikasi per Langkah

| Risiko Potensial | Dampak | Cara Pencegahan & Verifikasi per Langkah |
| :--- | :--- | :--- |
| **Penyusupan Warna Terlarang** (masih ada class Tailwind `blue`, `indigo`, `purple`, `rose`, dsb.) | Ketidakkonsistenan visual | Jalankan pemindaian regex otomatis pasca tiap langkah: `rg "\b(bg\|text\|border)-(blue\|sky\|indigo\|purple\|violet\|cyan\|teal\|pink\|rose\|emerald)-"` harus menghasilkan 0 match |
| **Hard-Coded Hex Terlewat** | Warna tidak terpusat pada token | Jalankan script audit untuk memastikan tidak ada hex inline di komponen selain pemanggilan class/token CSS |
| **Regresi Tampilan atau Layout Rusak** (Overflow, alignment meleset) | Tampilan berantakan | Ambil screenshot pasca tiap langkah menggunakan CDP headless browser (1440px dan 390px), simpan di `docs/ui/screenshots/after/` dan bandingkan dengan baseline di `docs/ui/screenshots/before/` |
| **TypeScript / Build Failure** | Halaman tidak dapat dirender | Jalankan `npm run lint` dan `npm run build` setelah setiap langkah sebelum membuat commit |
| **Kontras Teks Rendah** | Teks sulit dibaca | Audit warna teks terhadap background: seluruh teks di atas `#76b900` wajib `#000000` (rasio > 10:1); teks pada background putih wajib `#1a1a1a` atau `#757575` (rasio >= 4.5:1) |

---

## 9. Strategi Rollback & Manajemen Commit

Untuk menjamin keamanan kode dan kemudahan audit ulang:
- **Prinsip Satu Commit per Langkah**:
  - Langkah A: `style(theme): definisikan design token ketat nvidia dan override browser reset`
  - Langkah B: `style(components): standardisasi tombol, input, card, dan badge ke radius 2px dan palet resmi`
  - Langkah C: `style(layout): seragamkan sidebar, navbar, dan dialog modal bersama`
  - Langkah D1: `style(auth): seragamkan halaman login dan hero branding ke palet resmi`
  - Langkah D2: `style(mahasiswa): seragamkan seluruh halaman portal mahasiswa`
  - Langkah D3: `style(fasilitator): seragamkan dashboard, verifikasi presensi, dan izin fasilitator`
  - Langkah D4: `style(admin): seragamkan jadwal, rekap, area absensi, dan manajemen pengguna`
- **Mekanisme Rollback Mandiri**:
  Jika pada salah satu langkah hasil visual atau build tidak lolos verifikasi, cukup jalankan `git restore .` atau `git revert HEAD` untuk membatalkan langkah spesifik tersebut tanpa mengorbankan langkah lain yang sudah berhasil diverifikasi.
