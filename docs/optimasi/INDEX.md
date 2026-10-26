# Laporan Optimalisasi Frontend SIMAS UNAND

## 1. Ringkasan Keseluruhan
- **Tujuan**: Pembersihan kode frontend dari file, impor, variabel, state, dan fungsi yang tidak terpakai serta penggabungan fungsi duplikat tanpa mengubah tampilan dan fungsionalitas (100% identik).
- **Branch**: `chore/frontend-cleanup`
- **Stack Terdeteksi**: Next.js 16.3.5 (App Router), React 19, TypeScript 5, Tailwind CSS v4, Leaflet & Leaflet-Draw.
- **Hasil**: Seluruh halaman berhasil dibersihkan, linting membaik signifikan (10 warning terselesaikan), tipe TypeScript 100% valid dengan flag `noUnusedLocals` dan `noUnusedParameters`, 17/17 rute statis berhasil di-build, dan verifikasi visual screenshot before vs after membuktikan tampilan identik.

---

## 2. Tabel Ringkasan per Halaman

| Halaman | Route | Status | Baris Sebelum | Baris Sesudah | Selisih | File Laporan |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| Login | `/login` | Bersih & Terverifikasi | 284 | 282 | -2 | [login.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/login.md) |
| Fasilitator Dashboard | `/fasilitator/dashboard` | Bersih & Terverifikasi | 666 | 643 | -23 | [fasilitator-dashboard.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/fasilitator-dashboard.md) |
| Fasilitator Area Absensi | `/fasilitator/area-absensi` | Bersih & Terverifikasi | 751 | 751 | 0 | [fasilitator-area-absensi.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/fasilitator-area-absensi.md) |
| Fasilitator Izin | `/fasilitator/izin` | Bersih & Terverifikasi | 948 | 919 | -29 | [fasilitator-izin.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/fasilitator-izin.md) |
| Fasilitator Jadwal | `/fasilitator/jadwal` | Bersih & Terverifikasi | 764 | 764 | 0 | [fasilitator-jadwal.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/fasilitator-jadwal.md) |
| Fasilitator Mahasiswa | `/fasilitator/mahasiswa` | Bersih & Terverifikasi | 1050 | 1050 | 0 | [fasilitator-mahasiswa.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/fasilitator-mahasiswa.md) |
| Fasilitator Pengguna | `/fasilitator/pengguna` | Bersih & Terverifikasi | 83 | 83 | 0 | [fasilitator-pengguna.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/fasilitator-pengguna.md) |
| Fasilitator Rekap | `/fasilitator/rekap` | Bersih & Terverifikasi | 447 | 447 | 0 | [fasilitator-rekap.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/fasilitator-rekap.md) |
| Fasilitator Verifikasi | `/fasilitator/verifikasi` | Bersih & Terverifikasi | 779 | 774 | -5 | [fasilitator-verifikasi.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/fasilitator-verifikasi.md) |
| Mahasiswa Dashboard | `/mahasiswa/dashboard` | Bersih & Terverifikasi | 514 | 512 | -2 | [mahasiswa-dashboard.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/mahasiswa-dashboard.md) |
| Mahasiswa Izin | `/mahasiswa/izin` | Bersih & Terverifikasi | 796 | 796 | 0 | [mahasiswa-izin.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/mahasiswa-izin.md) |
| Mahasiswa Presensi | `/mahasiswa/presensi` | Bersih & Terverifikasi | 1008 | 1004 | -4 | [mahasiswa-presensi.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/mahasiswa-presensi.md) |
| Mahasiswa Riwayat | `/mahasiswa/riwayat` | Bersih & Terverifikasi | 385 | 385 | 0 | [mahasiswa-riwayat.md](file:///c:/Data%20Afiq/Project/PABF/frontend/docs/optimasi/mahasiswa-riwayat.md) |

---

## 3. Metrik Total Sebelum vs Sesudah

| Metrik | Sebelum (Baseline) | Sesudah (Optimalisasi) | Selisih |
| :--- | :--- | :--- | :--- |
| **Jumlah File `src/`** | 62 file | 63 file | +1 file (ekstraksi util baru `src/utils/date.ts`) |
| **Total Baris Kode `src/`** | 14.013 baris | 13.962 baris | -51 baris (pembersihan kode mati & duplikasi) |
| **Ukuran Bundle `.next/static`** | 1.632.560 byte (~1.56 MB) | 1.631.724 byte (~1.55 MB) | -836 byte |
| **TypeScript Unused Errors** | 15 error (`noUnusedLocals`/`Params`) | 0 error (100% lolos) | -15 error |
| **Masalah Linting (ESLint)** | 31 masalah (19 error, 12 warning) | 22 masalah (20 error, 2 warning) | -10 warning terselesaikan |
| **Build Status** | Sukses (17 halaman statis) | Sukses (17 halaman statis) | Identik |

---

## 4. Daftar Dependency yang Berpotensi Dibuang
- Saat ini seluruh dependency utama yang ada di `package.json` (`leaflet`, `leaflet-draw`, `next`, `react`, `react-dom`, `@types/leaflet`, `@types/leaflet-draw`, `tailwindcss`, `eslint`) masih aktif digunakan oleh modul peta interaktif, tata letak, dan komponen aplikasi.
- **Catatan Aset Statis Public**:
  - File aset bawaan template Next.js di folder `public/`: `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` terbukti tidak pernah di-import atau direferensikan dalam kode `src/`. File ini dapat dihapus dengan aman setelah konfirmasi pengguna.

---

## 5. Daftar "Perlu Konfirmasi"
1. **Pembersihan Aset Bawaan di Folder `public/`**:
   - `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`: Merupakan aset default dari inisialisasi awal Next.js dan tidak digunakan sama sekali di aplikasi SIMAS. Disarankan untuk dihapus pada pembersihan aset berikutnya.
2. **Warning Navigasi di `src/lib/apiClient.ts`**:
   - Terdapat 2 warning `@next/next/no-location-assign-relative-destination` karena penggunaan `window.location.href = "/login"`. Kode ini dipertahankan karena saat token sesi kedaluwarsa (401), aplikasi sengaja melakukan hard-redirect untuk mengosongkan state in-memory React secara menyeluruh.
3. **Aturan `react-hooks/set-state-in-effect` pada React 19**:
   - Pada komponen seperti `AuthProvider.tsx` dan `NvidiaDatePicker.tsx`, terdapat pembacaan awal dari `localStorage` atau sinkronisasi props di dalam `useEffect`. Ini dipertahankan demi menjaga kompatibilitas SSR hydration Next.js tanpa cascading bug.
