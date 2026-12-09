"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { api } from "@/lib/apiClient";

interface GedungData {
  id: number | null;
  nama_gedung: string;
  is_admin?: boolean;
  daftar_gedung?: Array<{ id: number; nama_gedung: string; jenis_penghuni?: string | null }>;
}

interface SummaryItem {
  nim: string;
  nama: string;
  gedung: string;
  kamar: string;
  hadir: number;
  terlambat: number;
  alfa: number;
  izin: number;
  sakit: number;
  total: number;
  persentase: number;
}

export default function FasilitatorRekapPage() {
  const now = new Date();
  const [filterBulan, setFilterBulan] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  );
  const [filterSesi, setFilterSesi] = useState<string>("all");
  const [filterKategori, setFilterKategori] = useState<string>("all"); // 'all' | 'baik' | 'cukup' | 'kurang'
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortOption, setSortOption] = useState<"default" | "mhs-asc" | "mhs-desc" | "kamar-asc" | "kamar-desc">("default");

  const [gedung, setGedung] = useState<GedungData | null>(null);
  const [selectedGedungId, setSelectedGedungId] = useState<string>("");
  const [summaryList, setSummaryList] = useState<SummaryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [exportingMode, setExportingMode] = useState<"summary" | "detail" | null>(null);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [tahun, bulan] = filterBulan.split("-").map(Number);
  const tanggalMulai = `${filterBulan}-01`;
  const tanggalSelesai = `${filterBulan}-${String(new Date(tahun, bulan, 0).getDate()).padStart(2, "0")}`;

  const showToast = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchRekap = useCallback(async () => {
    try {
      setLoading(true);
      const gedungQuery = selectedGedungId ? `?gedung_id=${selectedGedungId}` : "";
      // 1. Info gedung binaan (atau global / gedung terpilih untuk admin)
      const resGedung = await api.get<{ success: boolean; data: GedungData }>(
        `/api/fasil/gedung-saya${gedungQuery}`
      );
      if (resGedung?.data) {
        setGedung(resGedung.data);
      }

      // 2. Data rekapitulasi seluruh mahasiswa di gedung binaan / semua gedung
      const params = new URLSearchParams({
        tanggal_mulai: tanggalMulai,
        tanggal_selesai: tanggalSelesai,
        summary: "true",
      });
      if (filterSesi && filterSesi !== "all") {
        params.append("sesi", filterSesi);
      }
      if (selectedGedungId) {
        params.append("gedung_id", selectedGedungId);
      }

      const resRekap = await api.get<{
        success: boolean;
        data: {
          gedung_id: number | null;
          nama_gedung: string;
          summary: SummaryItem[];
          total_mahasiswa: number;
        };
      }>(`/api/fasil/presensi/rekap?${params.toString()}`);

      if (resRekap?.data?.summary) {
        setSummaryList(resRekap.data.summary);
      }
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal memuat rekap presensi.");
    } finally {
      setLoading(false);
    }
  }, [tanggalMulai, tanggalSelesai, filterSesi, selectedGedungId]);

  useEffect(() => {
    fetchRekap();
  }, [fetchRekap]);

  const handleExportCSV = async (mode: "summary" | "detail" = "summary") => {
    try {
      setExportingMode(mode);
      const params = new URLSearchParams({
        tanggal_mulai: tanggalMulai,
        tanggal_selesai: tanggalSelesai,
        mode,
      });
      if (filterSesi && filterSesi !== "all") {
        params.append("sesi", filterSesi);
      }
      if (selectedGedungId) {
        params.append("gedung_id", selectedGedungId);
      } else if (gedung?.id) {
        params.append("gedung_id", String(gedung.id));
      }

      const blob = await api.getBlob(`/api/fasil/presensi/export?${params.toString()}`);
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      const safeGedung = gedung?.nama_gedung ? gedung.nama_gedung.replace(/\s+/g, "_").toLowerCase() : "asrama";
      const filePrefix = mode === "detail" ? "log_presensi" : "rekap_presensi";
      a.download = `${filePrefix}_${safeGedung}_${tanggalMulai}_${tanggalSelesai}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
      showToast(
        "success",
        mode === "detail"
          ? "File log detail presensi berhasil diunduh."
          : "File rekapitulasi berhasil diunduh."
      );
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal mengekspor data.");
    } finally {
      setExportingMode(null);
    }
  };

  // Client-side filtering (Search + Kategori Kehadiran)
  const filtered = useMemo(() => {
    const list = summaryList.filter((item) => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          item.nama.toLowerCase().includes(q) ||
          item.nim.toLowerCase().includes(q) ||
          (item.kamar && item.kamar.toLowerCase().includes(q));
        if (!match) return false;
      }

      // 2. Filter Kategori Performa
      if (filterKategori === "baik" && item.persentase < 85) return false;
      if (filterKategori === "cukup" && (item.persentase < 75 || item.persentase >= 85)) return false;
      if (filterKategori === "kurang" && item.persentase >= 75) return false;

      return true;
    });

    if (sortOption === "mhs-asc") {
      return [...list].sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
    }
    if (sortOption === "mhs-desc") {
      return [...list].sort((a, b) => b.nama.localeCompare(a.nama, "id", { sensitivity: "base" }));
    }
    if (sortOption === "kamar-asc") {
      return [...list].sort((a, b) => {
        if (!a.kamar && !b.kamar) return 0;
        if (!a.kamar) return 1;
        if (!b.kamar) return -1;
        return a.kamar.localeCompare(b.kamar, "id", { numeric: true, sensitivity: "base" });
      });
    }
    if (sortOption === "kamar-desc") {
      return [...list].sort((a, b) => {
        if (!a.kamar && !b.kamar) return 0;
        if (!a.kamar) return 1;
        if (!b.kamar) return -1;
        return b.kamar.localeCompare(a.kamar, "id", { numeric: true, sensitivity: "base" });
      });
    }

    return list;
  }, [summaryList, searchQuery, filterKategori, sortOption]);

  const toggleSortMahasiswa = () => {
    if (sortOption === "mhs-asc") {
      setSortOption("mhs-desc");
    } else {
      setSortOption("mhs-asc");
    }
  };

  const toggleSortKamar = () => {
    if (sortOption === "kamar-asc") {
      setSortOption("kamar-desc");
    } else {
      setSortOption("kamar-asc");
    }
  };

  const formatTanggalRange = () => {
    try {
      const d1 = new Date(tanggalMulai);
      const d2 = new Date(tanggalSelesai);
      const opt: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
      return `${new Intl.DateTimeFormat("id-ID", opt).format(d1)} — ${new Intl.DateTimeFormat("id-ID", opt).format(d2)}`;
    } catch {
      return `${tanggalMulai} — ${tanggalSelesai}`;
    }
  };

  const getBulanNama = () => {
    try {
      const d = new Date(tahun, bulan - 1, 1);
      return d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
    } catch {
      return filterBulan;
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-16 w-full">
      {/* Toast Notification */}
      {notification && (
        <div
          role="status"
          className={`fixed top-4 right-4 z-50 px-4 py-3 border text-xs sm:text-sm font-semibold rounded-xl shadow-lg transition-all animate-in fade-in ${
            notification.type === "success"
              ? "bg-[#f4f9eb] text-[#000000] border-[#b8e667]"
              : "bg-[#fff1f2] text-[#e52020] border-[#fecaca]"
          }`}
        >
          {notification.message}
        </div>
      )}

      {/* ── Page Header (Clean, Rounded, NVIDIA Accent) ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#cccccc]">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#000000]">
              Rekap & Laporan Kehadiran
            </h1>
          </div>
          <div className="flex items-center gap-2 mt-1.5 text-xs sm:text-sm text-[#5e5e5e] flex-wrap">
            <span className="font-semibold text-[#000000]">
              {gedung?.nama_gedung || "Gedung Binaan"}
            </span>
            <span>•</span>
            <span className="text-[#1a1a1a] font-medium">
              Periode {getBulanNama()} ({formatTanggalRange()})
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {gedung?.is_admin && gedung.daftar_gedung && gedung.daftar_gedung.length > 0 && (
            <select
              aria-label="Filter gedung rekap"
              value={selectedGedungId}
              onChange={(e) => setSelectedGedungId(e.target.value)}
              className="h-9 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs sm:text-sm font-semibold text-[#000000] outline-none cursor-pointer"
            >
              <option value="">Semua Gedung Asrama</option>
              {gedung.daftar_gedung.map((g) => (
                <option key={g.id} value={String(g.id)}>
                  {g.nama_gedung}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={fetchRekap}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#f7f7f7] text-[#000000] border border-[#cccccc] font-semibold text-xs sm:text-sm rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            title="Segarkan Data Rekap"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className={loading ? "animate-spin" : ""}
            >
              <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2" />
            </svg>
            Refresh
          </button>

          <button
            type="button"
            disabled={exportingMode !== null || summaryList.length === 0}
            onClick={() => handleExportCSV("detail")}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#f7f7f7] text-[#000000] border border-[#cccccc] font-semibold text-xs sm:text-sm rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            title="Unduh log transaksi presensi per kejadian (waktu, GPS, area)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            {exportingMode === "detail" ? "Mengunduh..." : "Unduh Log Detail"}
          </button>

          {/* Primary Action Button (DESIGN.md: exactly 1 solid green button per screen) */}
          <button
            type="button"
            disabled={exportingMode !== null || summaryList.length === 0}
            onClick={() => handleExportCSV("summary")}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#76b900] hover:bg-[#5a8d00] text-black font-bold text-xs sm:text-sm rounded-lg shadow-xs transition-all disabled:opacity-50 cursor-pointer"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            {exportingMode === "summary" ? "Mengunduh..." : "Unduh Rekap CSV"}
          </button>
        </div>
      </div>

      {/* ── Filter & Search Toolbar (Smooth Rounded-xl) ── */}
      <div className="bg-white border border-[#cccccc] rounded-xl p-3.5 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Left Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Periode Bulan */}
          <div className="flex items-center gap-2">
            <label htmlFor="periode-bulan-input" className="text-xs font-semibold text-[#5e5e5e] whitespace-nowrap">
              Bulan:
            </label>
            <input
              id="periode-bulan-input"
              type="month"
              value={filterBulan}
              onChange={(e) => setFilterBulan(e.target.value)}
              className="h-9 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs font-medium text-[#000000] outline-none transition-colors"
            />
          </div>

          {/* Sesi Presensi */}
          <div className="flex items-center gap-2">
            <label htmlFor="filter-sesi-select" className="text-xs font-semibold text-[#5e5e5e] whitespace-nowrap">
              Sesi:
            </label>
            <select
              id="filter-sesi-select"
              value={filterSesi}
              onChange={(e) => setFilterSesi(e.target.value)}
              className="h-9 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs font-medium text-[#000000] outline-none cursor-pointer transition-colors"
            >
              <option value="all">Semua Sesi</option>
              <option value="subuh">Pagi (Subuh)</option>
              <option value="malam">Malam</option>
              <option value="kegiatan">Kegiatan Khusus</option>
            </select>
          </div>

          {/* Filter Kategori Performa */}
          <div className="flex items-center gap-2">
            <label htmlFor="filter-kategori-select" className="text-xs font-semibold text-[#5e5e5e] whitespace-nowrap">
              Status Disiplin:
            </label>
            <select
              id="filter-kategori-select"
              value={filterKategori}
              onChange={(e) => setFilterKategori(e.target.value)}
              className="h-9 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs font-medium text-[#000000] outline-none cursor-pointer transition-colors"
            >
              <option value="all">Semua Mahasiswa</option>
              <option value="baik">Sangat Baik (≥85%)</option>
              <option value="cukup">Cukup (75% - 84%)</option>
              <option value="kurang">Perlu Pembinaan (&lt;75%)</option>
            </select>
          </div>

          {/* Filter Urutan (Sorting) */}
          <div className="flex items-center gap-2">
            <label htmlFor="filter-sort-select" className="text-xs font-semibold text-[#5e5e5e] whitespace-nowrap">
              Urutkan:
            </label>
            <select
              id="filter-sort-select"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as "default" | "mhs-asc" | "mhs-desc" | "kamar-asc" | "kamar-desc")}
              className="h-9 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs font-medium text-[#000000] outline-none cursor-pointer transition-colors"
            >
              <option value="default">Default</option>
              <option value="mhs-asc">Mahasiswa (A — Z)</option>
              <option value="mhs-desc">Mahasiswa (Z — A)</option>
              <option value="kamar-asc">Kamar (0 — 3)</option>
              <option value="kamar-desc">Kamar (3 — 0)</option>
            </select>
          </div>
        </div>

        {/* Right Search Bar */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 md:w-64">
            <input
              type="text"
              placeholder="Cari nama, NIM, atau kamar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-8 pr-7 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs text-[#000000] placeholder:text-[#757575] outline-none transition-colors"
            />
            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-[#757575]">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-[#757575] hover:text-[#000000] text-xs cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <span className="text-xs text-[#5e5e5e] px-2.5 py-1.5 bg-[#f7f7f7] border border-[#cccccc] rounded-full whitespace-nowrap font-medium">
            <strong>{filtered.length}</strong> mahasiswa
          </span>
        </div>
      </div>

      {/* ── Table Section: Clean, Rounded & High-Density Data Grid ── */}
      <div className="w-full flex-1">
        {loading ? (
          <div className="bg-white border border-[#cccccc] rounded-xl p-12 text-center shadow-xs">
            <div className="w-6 h-6 border-2 border-[#76b900] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs sm:text-sm text-[#5e5e5e] font-medium">
              Memuat rekap kehadiran {gedung?.nama_gedung || ""}...
            </p>
          </div>
        ) : summaryList.length === 0 ? (
          /* Empty State jika belum ada mahasiswa di gedung ini */
          <div className="bg-white border border-[#cccccc] rounded-xl p-12 text-center shadow-xs">
            <p className="text-sm font-semibold text-[#000000]">Belum Ada Mahasiswa Terdaftar</p>
            <p className="text-xs text-[#5e5e5e] mt-1">
              Tidak ada data mahasiswa pada gedung binaan Anda.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          /* Empty filter match */
          <div className="bg-white border border-[#cccccc] rounded-xl p-12 text-center shadow-xs">
            <p className="text-sm font-semibold text-[#000000]">Hasil Pencarian Tidak Ditemukan</p>
            <p className="text-xs text-[#5e5e5e] mt-1">
              Tidak ada mahasiswa yang cocok dengan kriteria &quot;{searchQuery}&quot; atau filter disiplin terpilih.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setFilterKategori("all");
              }}
              className="mt-3 text-xs text-[#000000] font-semibold underline cursor-pointer"
            >
              Reset Filter & Pencarian
            </button>
          </div>
        ) : (
          <div className="bg-white border border-[#cccccc] rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f7f7f7] text-[#000000] border-b border-[#cccccc] font-semibold text-xs tracking-wide">
                  <tr>
                    <th className="px-5 py-3.5 w-12 text-center text-[#5e5e5e]">No</th>
                    <th
                      className="px-5 py-3.5 cursor-pointer select-none group hover:bg-[#ebebeb] transition-colors"
                      onClick={toggleSortMahasiswa}
                      title={
                        sortOption === "mhs-asc"
                          ? "Sedang diurutkan A — Z. Klik untuk urut Z — A"
                          : sortOption === "mhs-desc"
                          ? "Sedang diurutkan Z — A. Klik untuk urut A — Z"
                          : "Klik untuk mengurutkan Nama Mahasiswa (A — Z)"
                      }
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Mahasiswa</span>
                        {sortOption === "mhs-asc" ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#f4f9eb] text-[#000000] border border-[#b8e667] rounded-md text-[10px] font-bold">
                            A-Z ↑
                          </span>
                        ) : sortOption === "mhs-desc" ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#f4f9eb] text-[#000000] border border-[#b8e667] rounded-md text-[10px] font-bold">
                            Z-A ↓
                          </span>
                        ) : (
                          <svg className="w-3.5 h-3.5 text-[#757575] opacity-40 group-hover:opacity-100 transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M7 15l5 5 5-5M7 9l5-5 5 5" />
                          </svg>
                        )}
                      </div>
                    </th>
                    <th
                      className="px-5 py-3.5 cursor-pointer select-none group hover:bg-[#ebebeb] transition-colors"
                      onClick={toggleSortKamar}
                      title={
                        sortOption === "kamar-asc"
                          ? "Sedang diurutkan 1 — 3. Klik untuk 3 — 1"
                          : sortOption === "kamar-desc"
                          ? "Sedang diurutkan 3 — 1. Klik untuk 1 — 3"
                          : "Klik untuk mengurutkan Nomor Kamar"
                      }
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Kamar</span>
                        {sortOption === "kamar-asc" ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#f4f9eb] text-[#000000] border border-[#b8e667] rounded-md text-[10px] font-bold">
                            1-3 ↑
                          </span>
                        ) : sortOption === "kamar-desc" ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#f4f9eb] text-[#000000] border border-[#b8e667] rounded-md text-[10px] font-bold">
                            3-1 ↓
                          </span>
                        ) : (
                          <svg className="w-3.5 h-3.5 text-[#757575] opacity-40 group-hover:opacity-100 transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M7 15l5 5 5-5M7 9l5-5 5 5" />
                          </svg>
                        )}
                      </div>
                    </th>
                    <th className="px-5 py-3.5 text-center">Hadir</th>
                    <th className="px-5 py-3.5 text-center">Terlambat</th>
                    <th className="px-5 py-3.5 text-center">Izin / Sakit</th>
                    <th className="px-5 py-3.5 text-center">Alfa</th>
                    <th className="px-5 py-3.5 text-center">Total Sesi</th>
                    <th className="px-5 py-3.5 text-right">Persentase</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f7f7f7] bg-white">
                  {filtered.map((item, idx) => (
                    <tr
                      key={item.nim}
                      className="hover:bg-[#f7f7f7] transition-colors"
                    >
                      {/* Nomor Urut */}
                      <td className="px-5 py-3.5 text-center font-mono text-[#757575]">
                        {idx + 1}
                      </td>

                      {/* Mahasiswa Info */}
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-[#000000] block">
                          {item.nama}
                        </span>
                        <span className="text-[11px] font-mono text-[#5e5e5e]">{item.nim}</span>
                      </td>

                      {/* Nomor Kamar */}
                      <td className="px-5 py-3.5 text-[#1a1a1a] font-medium">
                        Kamar {item.kamar || "-"}
                      </td>

                      {/* Hadir */}
                      <td className="px-5 py-3.5 text-center">
                        <span className="font-mono font-semibold text-[#000000] bg-[#f4f9eb] px-2.5 py-0.5 rounded-full border border-[#b8e667]">
                          {item.hadir}
                        </span>
                      </td>

                      {/* Terlambat */}
                      <td className="px-5 py-3.5 text-center">
                        <span className="font-mono font-semibold text-[#df6500] bg-[#fffbeb] px-2.5 py-0.5 rounded-full border border-[#fde68a]">
                          {item.terlambat}
                        </span>
                      </td>

                      {/* Izin / Sakit */}
                      <td className="px-5 py-3.5 text-center">
                        <span className="font-mono font-semibold text-[#df6500] bg-[#fffbeb] px-2.5 py-0.5 rounded-full border border-[#fde68a]">
                          {item.izin + item.sakit}
                        </span>
                      </td>

                      {/* Alfa */}
                      <td className="px-5 py-3.5 text-center">
                        <span className="font-mono font-semibold text-[#e52020] bg-[#fff1f2] px-2.5 py-0.5 rounded-full border border-[#fecaca]">
                          {item.alfa}
                        </span>
                      </td>

                      {/* Total Sesi */}
                      <td className="px-5 py-3.5 text-center font-mono font-medium text-[#5e5e5e]">
                        {item.total}
                      </td>

                      {/* Persentase Kehadiran Badge */}
                      <td className="px-5 py-3.5 text-right">
                        <span
                          className={`inline-block px-2.5 py-1 text-xs font-semibold rounded-full border ${
                            item.persentase >= 85
                              ? "bg-[#f4f9eb] text-[#000000] border-[#b8e667]"
                              : item.persentase >= 75
                              ? "bg-[#fffbeb] text-[#df6500] border-[#fde68a]"
                              : "bg-[#fff1f2] text-[#e52020] border-[#fecaca]"
                          }`}
                        >
                          {item.persentase}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Table Footer Summary */}
            <div className="p-4 border-t border-[#cccccc] bg-[#f7f7f7] flex flex-wrap items-center justify-between text-xs text-[#5e5e5e] gap-2">
              <div>
                Menampilkan <strong>{filtered.length}</strong> mahasiswa pada {gedung?.nama_gedung || "Gedung Asrama"}
              </div>
              <div className="flex items-center gap-4 text-[11px]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#000000]" /> Sangat Baik (≥85%)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#df6500]" /> Cukup (75-84%)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#e52020]" /> Pembinaan (&lt;75%)
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
