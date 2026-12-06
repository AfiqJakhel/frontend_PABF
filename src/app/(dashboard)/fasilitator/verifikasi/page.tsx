"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { api } from "@/lib/apiClient";
import ProtectedPhoto from "@/components/ui/ProtectedPhoto";

interface PresensiVerifikasiItem {
  id: number | null;
  user_id: number;
  nim: string;
  nama_mahasiswa: string;
  gedung: string;
  kamar: string;
  sesi: string;
  tanggal: string;
  waktu: string | null;
  status: string; // 'hadir' | 'terlambat' | 'alfa' | 'izin' | 'sakit' | 'belum_absen'
  foto_wajah?: string | null;
  foto_url?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  area_absensi_id?: number | null;
  area_nama?: string | null;
  location_valid: boolean;
  keterangan?: string | null;
  has_record?: boolean;
}

interface ApiResponseVerifikasi {
  gedung_id: number | null;
  nama_gedung: string;
  is_admin?: boolean;
  daftar_gedung?: Array<{ id: number; nama_gedung: string; jenis_penghuni?: string | null }>;
  tanggal: string;
  sesi: string;
  server_time: string;
  waktu_mulai: string | null;
  waktu_selesai: string | null;
  is_active: boolean;
  is_ended: boolean;
  counts?: {
    all: number;
    belum_absen: number;
    hadir: number;
    alfa: number;
    terlambat: number;
    izin: number;
    sakit: number;
    luar_zona: number;
    dalam_zona: number;
  };
  items: PresensiVerifikasiItem[];
  total: number;
  page: number;
  pages: number;
  per_page: number;
}

const STATUS_STYLES: Record<string, string> = {
  hadir: "bg-[#f4f9eb] text-[#000000] border-[#b8e667]",
  terlambat: "bg-[#fffbeb] text-[#df6500] border-[#fde68a]",
  alfa: "bg-[#fff1f2] text-[#e52020] border-[#fecaca]",
  izin: "bg-[#fffbeb] text-[#df6500] border-[#fde68a]",
  sakit: "bg-[#fffbeb] text-[#df6500] border-[#fde68a]",
  belum_absen: "bg-[#f7f7f7] text-[#757575] border-[#cccccc]",
};

function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  const labelMap: Record<string, string> = {
    hadir: "Hadir",
    terlambat: "Terlambat",
    alfa: "Alfa",
    izin: "Izin",
    sakit: "Sakit",
    belum_absen: "Belum Absen",
  };
  const label = labelMap[key] || key;
  return (
    <span
      className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
        STATUS_STYLES[key] ?? "bg-[#f7f7f7] text-[#757575] border-[#cccccc]"
      }`}
    >
      {label}
    </span>
  );
}

function formatTime(waktu: string | null) {
  if (!waktu) return "-";
  const d = new Date(waktu);
  if (Number.isNaN(d.getTime())) return "-";
  return `${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB`;
}

function formatDate(tanggal: string | null) {
  if (!tanggal) return "-";
  const d = new Date(tanggal);
  if (Number.isNaN(d.getTime())) return tanggal;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function getTodayLocal(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function formatLongDate(tanggal: string) {
  const d = new Date(`${tanggal}T00:00:00`);
  if (Number.isNaN(d.getTime())) return tanggal;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function formatClockOnly(isoString: string | null) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export default function FasilitatorVerifikasiPage() {
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterSesi, setFilterSesi] = useState<string>("subuh");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [activeDate, setActiveDate] = useState<string>(getTodayLocal);
  const [namaGedung, setNamaGedung] = useState<string>("");
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [daftarGedung, setDaftarGedung] = useState<Array<{ id: number; nama_gedung: string }>>([]);
  const [selectedGedungId, setSelectedGedungId] = useState<string>("");

  const [attendances, setAttendances] = useState<PresensiVerifikasiItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [sessionMeta, setSessionMeta] = useState<{
    waktu_mulai: string | null;
    waktu_selesai: string | null;
    is_active: boolean;
    is_ended: boolean;
    counts?: Record<string, number>;
  }>({
    waktu_mulai: null,
    waktu_selesai: null,
    is_active: false,
    is_ended: false,
  });

  const requestSeq = useRef(0);
  const activeDateRef = useRef(activeDate);

  // Modal states
  const [detailItem, setDetailItem] = useState<PresensiVerifikasiItem | null>(null);
  const [rejectItem, setRejectItem] = useState<PresensiVerifikasiItem | null>(null);
  const [rejectReason, setRejectReason] = useState<string>("");

  // Debounce search query (350ms)
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 350);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Backend scopes by logged-in facilitator's building (or all buildings / selected gedung for admin).
  const fetchVerifikasi = useCallback(async () => {
    const seq = ++requestSeq.current;
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterStatus && filterStatus !== "all") {
        params.append("status", filterStatus);
      }
      params.append("sesi", filterSesi);
      if (debouncedSearch) {
        params.append("search", debouncedSearch);
      }
      if (selectedGedungId) {
        params.append("gedung_id", selectedGedungId);
      }
      params.append("per_page", "50");

      const res = await api.get<{ success: boolean; data: ApiResponseVerifikasi }>(
        `/api/fasil/presensi/verifikasi?${params.toString()}`
      );
      if (seq !== requestSeq.current) return; // stale response

      if (res.success && res.data) {
        setAttendances(res.data.items || []);
        if (res.data.nama_gedung) setNamaGedung(res.data.nama_gedung);
        if (typeof res.data.is_admin === "boolean") setIsAdmin(res.data.is_admin);
        if (res.data.daftar_gedung) setDaftarGedung(res.data.daftar_gedung);
        setSessionMeta({
          waktu_mulai: res.data.waktu_mulai,
          waktu_selesai: res.data.waktu_selesai,
          is_active: res.data.is_active,
          is_ended: res.data.is_ended,
          counts: res.data.counts,
        });
      } else {
        setAttendances([]);
      }
    } catch (err: unknown) {
      if (seq !== requestSeq.current) return;
      const msg = err instanceof Error ? err.message : "Gagal memuat daftar verifikasi presensi.";
      setAttendances([]);
      setNotification({ type: "error", message: msg });
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [filterStatus, filterSesi, debouncedSearch, selectedGedungId]);

  // Refetch on mount, tab/filter change, and day change (activeDate)
  useEffect(() => {
    fetchVerifikasi();
  }, [fetchVerifikasi, activeDate]);

  // Auto-refresh when session window ends (Requirement 8)
  useEffect(() => {
    if (sessionMeta.is_ended || !sessionMeta.waktu_selesai) return;
    const endTime = new Date(sessionMeta.waktu_selesai).getTime();
    const now = Date.now();
    const diff = endTime - now;
    if (diff > 0 && diff < 86400000) {
      const timer = setTimeout(() => {
        fetchVerifikasi();
      }, diff + 1000);
      return () => clearTimeout(timer);
    }
  }, [sessionMeta.is_ended, sessionMeta.waktu_selesai, fetchVerifikasi]);

  // Detect day change (interval + tab focus): reset to today's data and the Subuh tab
  useEffect(() => {
    const checkDate = () => {
      const today = getTodayLocal();
      if (activeDateRef.current === today) return;
      activeDateRef.current = today;
      setAttendances([]);
      setFilterSesi("subuh");
      setFilterStatus("all");
      setSearchQuery("");
      setDetailItem(null);
      setRejectItem(null);
      setActiveDate(today);
    };
    const timer = setInterval(checkDate, 30000);
    document.addEventListener("visibilitychange", checkDate);
    window.addEventListener("focus", checkDate);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", checkDate);
      window.removeEventListener("focus", checkDate);
    };
  }, []);

  const handleApprove = async (item: PresensiVerifikasiItem) => {
    if (!item.has_record || !item.id) {
      setNotification({ type: "error", message: "Mahasiswa belum melakukan presensi." });
      return;
    }
    try {
      setActionLoadingId(item.user_id);
      const res = await api.patch<{ success: boolean; message: string }>(
        `/api/fasil/presensi/${item.id}/status`,
        {
          status: "hadir",
          keterangan: "Diverifikasi & disetujui oleh Fasilitator",
        }
      );

      if (res.success) {
        setDetailItem(null);
        setNotification({ type: "success", message: `Presensi ${item.nama_mahasiswa} berhasil disetujui.` });
        await fetchVerifikasi();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyetujui presensi.";
      setNotification({ type: "error", message: msg });
    } finally {
      setActionLoadingId(null);
    }
  };

  const openRejectModal = (item: PresensiVerifikasiItem) => {
    if (!item.has_record || !item.id) {
      setNotification({ type: "error", message: "Mahasiswa belum melakukan presensi." });
      return;
    }
    setRejectItem(item);
    setRejectReason("");
  };

  const getCleanNote = (item: PresensiVerifikasiItem) =>
    item.keterangan
      ? item.keterangan
          .replace(/Diverifikasi & disetujui oleh Fasilitator/gi, "")
          .replace(/Presensi di luar area absensi yang valid/gi, "")
          .replace(/Di luar area absensi/gi, "")
          .replace(/Akurasi GPS \+\/- \d+m/gi, "")
          .replace(/Ditolak Fasil: Lokasi\/foto tidak valid/gi, "")
          .replace(/Ditolak Fasil:/gi, "")
          .replace(/\|/g, "")
          .trim()
      : "";

  const canApprove = (item: PresensiVerifikasiItem) =>
    Boolean(
      item.has_record &&
      item.id &&
      item.waktu &&
      item.status.toLowerCase() !== "hadir" &&
      item.status.toLowerCase() !== "belum_absen"
    );

  const canReject = (item: PresensiVerifikasiItem) =>
    Boolean(
      item.has_record &&
      item.id &&
      item.waktu &&
      item.status.toLowerCase() !== "alfa" &&
      item.status.toLowerCase() !== "belum_absen"
    );

  const handleConfirmReject = async () => {
    if (!rejectItem) return;
    try {
      setActionLoadingId(rejectItem.user_id);
      const note = rejectReason.trim()
        ? `Ditolak Fasil: ${rejectReason.trim()}`
        : "Ditolak Fasil: Lokasi/foto tidak valid";

      const finalKeterangan = rejectItem.keterangan
        ? `${rejectItem.keterangan} | ${note}`
        : note;

      let res;
      if (rejectItem.id) {
        res = await api.patch<{ success: boolean; message: string }>(
          `/api/fasil/presensi/${rejectItem.id}/status`,
          {
            status: "alfa",
            keterangan: finalKeterangan,
          }
        );
      } else {
        res = await api.post<{ success: boolean; message: string }>(
          "/api/fasil/presensi/manual",
          {
            user_id: rejectItem.user_id,
            sesi: rejectItem.sesi,
            tanggal: rejectItem.tanggal,
            status: "alfa",
            keterangan: finalKeterangan,
          }
        );
      }

      if (res.success) {
        setNotification({ type: "success", message: `Presensi ${rejectItem.nama_mahasiswa} ditandai Alfa.` });
        setDetailItem(null);
        setRejectItem(null);
        await fetchVerifikasi();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menolak presensi.";
      setNotification({ type: "error", message: msg });
    } finally {
      setActionLoadingId(null);
    }
  };

  const counts = sessionMeta.counts;

  return (
    <div className="flex flex-col gap-6 pb-16 w-full">
      {/* ── Breadcrumb & Page Title ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2">
        <div>
          <h1 className="ui-page-title">
            Verifikasi Presensi
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <p className="ui-meta">
              {namaGedung ? `${namaGedung} · ` : ""}{formatLongDate(activeDate)}
            </p>
            {sessionMeta.waktu_mulai && sessionMeta.waktu_selesai && (
              <span className="text-xs px-2 py-0.5 rounded bg-[#f7f7f7] text-[#5e5e5e] font-mono">
                {formatClockOnly(sessionMeta.waktu_mulai)} - {formatClockOnly(sessionMeta.waktu_selesai)} WIB
                {sessionMeta.is_active && (
                  <span className="ml-1.5 text-[#000000] font-bold">● Aktif</span>
                )}
                {sessionMeta.is_ended && (
                  <span className="ml-1.5 text-[#5e5e5e] font-medium">● Selesai</span>
                )}
                {!sessionMeta.is_active && !sessionMeta.is_ended && (
                  <span className="ml-1.5 text-[#5e5e5e] font-medium">● Belum Dimulai</span>
                )}
              </span>
            )}
          </div>
        </div>
        {isAdmin && daftarGedung.length > 0 && (
          <div className="flex items-center gap-2">
            <label htmlFor="verif-gedung-filter" className="text-xs font-semibold text-[#5e5e5e] whitespace-nowrap">
              Gedung:
            </label>
            <select
              id="verif-gedung-filter"
              value={selectedGedungId}
              onChange={(e) => setSelectedGedungId(e.target.value)}
              className="h-9 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs font-semibold text-[#000000] outline-none cursor-pointer"
            >
              <option value="">Semua Gedung Asrama</option>
              {daftarGedung.map((g) => (
                <option key={g.id} value={String(g.id)}>
                  {g.nama_gedung}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ── Alert Notification ── */}
      {notification && (
        <div
          role="status"
          className={`p-4 border rounded-lg text-sm font-medium flex items-center justify-between gap-3 shadow-xs ${
            notification.type === "success"
              ? "bg-[#f4f9eb] border-[#b8e667] text-[#000000]"
              : "bg-[#fff1f2] border-[#fecaca] text-[#e52020]"
          }`}
        >
          <div className="flex items-center gap-2">
            <span>{notification.type === "success" ? "✓" : "⚠️"}</span>
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-xs font-bold uppercase tracking-wider hover:underline cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── SUB-NAV TABS (STATUS FILTER TABS) ── */}
      <div className="border-b border-[#cccccc] -mx-4 sm:mx-0 px-4 sm:px-0 overflow-x-auto scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <nav className="flex items-center gap-6 sm:gap-8 min-w-max -mb-[1px]">
          {[
            { key: "all", label: "Semua Mahasiswa", badge: counts?.all },
            { key: "belum_absen", label: "Belum Absen", badge: counts?.belum_absen },
            { key: "hadir", label: "Hadir", badge: counts?.hadir },
            { key: "alfa", label: "Alfa", badge: counts?.alfa },
            { key: "luar_zona", label: "Luar Zona", badge: counts?.luar_zona },
            { key: "terlambat", label: "Terlambat", badge: counts?.terlambat },
          ].map((tab) => {
            const isActive = filterStatus === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterStatus(tab.key)}
                className={`h-11 border-b-2 text-sm font-semibold transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap bg-transparent px-1 ${
                  isActive
                    ? "border-[#76b900] text-[#76b900]"
                    : "border-transparent text-[#5e5e5e] hover:text-[#000000]"
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold leading-none ${
                      isActive
                        ? "bg-[#76b900] text-white"
                        : "bg-[#f7f7f7] text-[#5e5e5e]"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* ── RESPONSIVE TOOLBAR (SESI CHIPS + SEARCH + REFRESH) ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Sesi Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#757575] mr-1 hidden sm:inline">
            Sesi:
          </span>
          {[
            { key: "subuh", label: "Subuh" },
            { key: "malam", label: "Malam" },
            { key: "kegiatan", label: "Kegiatan" },
          ].map((s) => {
            const isSelected = filterSesi === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => setFilterSesi(s.key)}
                className={`h-8 px-3 text-xs font-bold uppercase tracking-wider rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? "bg-[#000000] text-white border border-[#000000]"
                    : "bg-white hover:bg-[#f7f7f7] text-[#555555] hover:text-[#000000] border border-[#cccccc]"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        {/* Search Input + Refresh */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 sm:w-60 min-w-[180px]">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#757575]">
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Cari NIM atau nama..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-8 pr-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-[2px] text-xs text-[#000000] placeholder:text-[#757575] outline-none transition-colors"
            />
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={fetchVerifikasi}
            disabled={loading}
            className="h-8 px-3 bg-white hover:bg-[#f7f7f7] text-[#000000] border border-[#cccccc] rounded-[2px] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors whitespace-nowrap"
            title="Muat ulang data"
          >
            <svg
              className={`w-3 h-3 ${loading ? "animate-spin" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
            </svg>
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* ── Loading / Empty State ── */}
      {loading ? (
        <div className="py-16 text-center">
          <div className="w-6 h-6 border-2 border-[#000000] border-t-[#76b900] rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs font-mono uppercase tracking-wider text-[#757575]">
            Memuat data presensi...
          </p>
        </div>
      ) : attendances.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm font-semibold text-[#000000]">
            Belum ada data presensi untuk tanggal ini.
          </p>
          <p className="text-xs text-[#757575] mt-1 font-mono">
            Belum ada presensi yang tercatat.
          </p>
        </div>
      ) : (
        /* ── EXPLORER-STYLE LIST ── */
        <div className="bg-white rounded-xl border border-[#cccccc]" role="table" aria-label="Daftar presensi untuk diverifikasi">
          {/* Column header (desktop only) */}
          <div
            role="row"
            className="hidden lg:grid grid-cols-[48px_minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1fr)] gap-4 px-5 py-3 border-b border-[#cccccc] bg-[#f7f7f7] rounded-t-xl text-xs font-semibold text-[#5e5e5e]"
          >
            <span role="columnheader">Foto</span>
            <span role="columnheader">Mahasiswa</span>
            <span role="columnheader">Kamar</span>
            <span role="columnheader">Sesi</span>
            <span role="columnheader">Waktu</span>
            <span role="columnheader">Lokasi</span>
            <span role="columnheader">Status</span>
          </div>

          <div className="divide-y divide-[#f7f7f7]">
          {attendances.map((item) => {
            const isOutsideZone = item.has_record && !item.location_valid;

            return (
              <div
                key={item.user_id}
                role="row"
                tabIndex={0}
                onClick={() => setDetailItem(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setDetailItem(item);
                }}
                title="Klik untuk melihat detail presensi"
                className="relative grid grid-cols-[48px_1fr] lg:grid-cols-[48px_minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1fr)] items-center gap-x-4 gap-y-1 px-4 sm:px-5 py-3.5 cursor-pointer transition-colors hover:bg-[#f7f7f7] last:rounded-b-xl focus:outline-none focus-visible:bg-[#f7f7f7]"
              >
                {/* Thumbnail / Avatar */}
                <div role="cell" className="self-start lg:self-center">
                  <div className="relative h-12 w-12 overflow-hidden rounded-md bg-[#cccccc] flex items-center justify-center">
                    <ProtectedPhoto
                      fotoWajah={item.foto_wajah}
                      alt={`Foto presensi ${item.nama_mahasiswa}`}
                      className="h-full w-full object-cover"
                      fallback={
                        <span className="font-bold text-xs text-[#5e5e5e]">
                          {item.nama_mahasiswa ? item.nama_mahasiswa.charAt(0).toUpperCase() : "-"}
                        </span>
                      }
                    />
                  </div>
                </div>

                {/* Mahasiswa */}
                <div role="cell" className="min-w-0">
                  <div className="text-[15px] font-semibold text-[#000000] truncate">{item.nama_mahasiswa}</div>
                  <div className="text-xs font-mono text-[#5e5e5e]">NIM {item.nim}</div>
                  {/* Compact meta line for mobile/tablet */}
                  <div className="lg:hidden mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#1a1a1a]">
                    <span>Kamar {item.kamar}</span>
                    <span className="text-[#757575]">·</span>
                    <span className="capitalize">{item.sesi}</span>
                    <span className="text-[#757575]">·</span>
                    <span>{formatTime(item.waktu)}</span>
                    <span className="text-[#757575]">·</span>
                    <StatusBadge status={item.status} />
                  </div>
                </div>

                {/* Desktop columns */}
                <div role="cell" className="hidden lg:block text-sm text-[#1a1a1a] truncate">{item.kamar}</div>
                <div role="cell" className="hidden lg:block text-sm text-[#1a1a1a] capitalize">{item.sesi}</div>
                <div role="cell" className="hidden lg:block">
                  <div className="text-sm text-[#000000]">{formatTime(item.waktu)}</div>
                  <div className="text-xs text-[#5e5e5e]">{formatDate(item.tanggal)}</div>
                </div>
                <div role="cell" className="hidden lg:block min-w-0">
                  {item.has_record ? (
                    <>
                      <div className={`text-sm font-medium truncate ${isOutsideZone ? "text-[#df6500]" : "text-[#000000]"}`}>
                        {isOutsideZone ? "Di luar area" : item.area_nama || "Dalam area"}
                      </div>
                      <div className="text-xs text-[#5e5e5e]">
                        {item.accuracy ? `Akurasi ±${Math.round(item.accuracy)} m` : "Akurasi tidak tercatat"}
                      </div>
                    </>
                  ) : (
                    <div className="text-sm text-[#757575] italic">Belum absen</div>
                  )}
                </div>
                <div role="cell" className="hidden lg:block">
                  <StatusBadge status={item.status} />
                </div>
              </div>
            );
          })}
          </div>
        </div>
      )}

      {/* ── Detail Modal ── */}
      {detailItem && (() => {
        const cleanNote = getCleanNote(detailItem);
        const isOutsideZone = detailItem.has_record && !detailItem.location_valid;
        const isBusy = actionLoadingId === detailItem.user_id;
        return (
          <div
            className="fixed inset-0 z-40 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-xs"
            onClick={() => setDetailItem(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="detail-title"
              className="w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#cccccc]">
                <div className="min-w-0">
                  <h2 id="detail-title" className="text-lg sm:text-xl font-semibold text-[#000000] truncate">
                    {detailItem.nama_mahasiswa}
                  </h2>
                  <p className="text-sm font-mono text-[#5e5e5e]">NIM {detailItem.nim}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  className="h-10 px-3 text-sm font-medium text-[#5e5e5e] hover:bg-[#f7f7f7] rounded-lg cursor-pointer"
                >
                  Tutup
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 sm:p-6">
                <div className="relative aspect-4/3 w-full overflow-hidden rounded-lg bg-[#000000] flex flex-col items-center justify-center text-center p-4">
                  <ProtectedPhoto
                    fotoWajah={detailItem.foto_wajah}
                    alt={`Foto presensi ${detailItem.nama_mahasiswa}`}
                    className="h-full w-full object-contain"
                    fallback={
                      <>
                        <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white font-bold text-lg mb-2">
                          {detailItem.nama_mahasiswa ? detailItem.nama_mahasiswa.charAt(0).toUpperCase() : "?"}
                        </div>
                        <span className="text-sm font-medium text-white/80">Belum Ada Foto Presensi</span>
                        <span className="text-xs text-white/50 mt-1 max-w-[220px]">
                          {detailItem.status === "alfa"
                            ? "Mahasiswa tidak melakukan presensi hingga sesi berakhir."
                            : "Mahasiswa belum melakukan presensi mandiri."}
                        </span>
                      </>
                    }
                  />
                </div>

                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm content-start">
                  <dt className="text-[#5e5e5e]">Status</dt>
                  <dd><StatusBadge status={detailItem.status} /></dd>
                  <dt className="text-[#5e5e5e]">Gedung</dt>
                  <dd className="text-[#000000]">{detailItem.gedung}</dd>
                  <dt className="text-[#5e5e5e]">Kamar</dt>
                  <dd className="text-[#000000]">{detailItem.kamar}</dd>
                  <dt className="text-[#5e5e5e]">Sesi</dt>
                  <dd className="text-[#000000] capitalize">{detailItem.sesi}</dd>
                  <dt className="text-[#5e5e5e]">Waktu</dt>
                  <dd className="text-[#000000]">
                    {detailItem.waktu
                      ? `${formatDate(detailItem.tanggal)} · ${formatTime(detailItem.waktu)}`
                      : "Belum melakukan presensi"}
                  </dd>
                  <dt className="text-[#5e5e5e]">Lokasi</dt>
                  <dd className={detailItem.has_record ? (isOutsideZone ? "text-[#df6500] font-medium" : "text-[#000000] font-medium") : "text-[#5e5e5e]"}>
                    {detailItem.has_record
                      ? (isOutsideZone ? "Di luar area presensi" : detailItem.area_nama || "Dalam area presensi")
                      : "Belum ada catatan lokasi"}
                  </dd>
                  <dt className="text-[#5e5e5e]">Akurasi</dt>
                  <dd className="text-[#000000]">
                    {detailItem.accuracy ? `±${Math.round(detailItem.accuracy)} meter` : "Tidak tercatat"}
                  </dd>
                  {detailItem.latitude != null && detailItem.longitude != null && (
                    <>
                      <dt className="text-[#5e5e5e]">Koordinat</dt>
                      <dd className="text-[#000000] font-mono text-xs break-all">
                        {detailItem.latitude}, {detailItem.longitude}
                      </dd>
                    </>
                  )}
                  {cleanNote && (
                    <>
                      <dt className="text-[#5e5e5e]">Catatan</dt>
                      <dd className="text-[#000000]">{cleanNote}</dd>
                    </>
                  )}
                </dl>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-5 sm:px-6 py-4 border-t border-[#cccccc] bg-[#f7f7f7] sm:rounded-b-2xl">
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  className="h-11 px-5 bg-white hover:bg-[#f7f7f7] text-[#5e5e5e] border border-[#cccccc] rounded-lg text-sm font-semibold transition-colors cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => openRejectModal(detailItem)}
                  disabled={isBusy || !canReject(detailItem)}
                  title={!detailItem.has_record ? "Mahasiswa belum melakukan presensi" : undefined}
                  className="h-11 px-5 bg-white hover:bg-[#fff1f2] text-[#e52020] border border-[#fecaca] rounded-lg text-sm font-semibold transition-colors disabled:opacity-40 disabled:border-[#cccccc] disabled:text-[#757575] disabled:hover:bg-white disabled:cursor-not-allowed cursor-pointer"
                >
                  Tolak
                </button>
                <button
                  type="button"
                  onClick={() => handleApprove(detailItem)}
                  disabled={isBusy || !canApprove(detailItem)}
                  title={!detailItem.has_record ? "Mahasiswa belum melakukan presensi" : undefined}
                  className="h-11 px-5 bg-[#76b900] hover:bg-[#5a8d00] text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-40 disabled:bg-[#757575] disabled:cursor-not-allowed cursor-pointer"
                >
                  {isBusy ? "Memproses..." : "Setujui"}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Rejection Modal ── */}
      {rejectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-sm bg-white border border-[#cccccc] rounded-xl p-5 shadow-xl">
            <h3 className="text-base font-bold text-[#000000] tracking-tight">
              Tolak Presensi {rejectItem.nama_mahasiswa}?
            </h3>
            <p className="text-xs text-[#5e5e5e] mt-1">
              Status presensi akan diubah menjadi <strong>ALFA</strong>.
            </p>

            <div className="mt-4 space-y-3">
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Alasan penolakan (opsional)..."
                className="w-full h-10 px-3.5 bg-white border border-[#cccccc] focus:border-[#e52020] rounded-lg text-xs sm:text-sm text-[#000000] outline-none"
              />

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#cccccc]">
                <button
                  type="button"
                  onClick={() => setRejectItem(null)}
                  disabled={actionLoadingId === rejectItem.user_id}
                  className="ui-btn-secondary text-xs sm:text-sm"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReject}
                  disabled={actionLoadingId === rejectItem.user_id}
                  className="ui-btn-danger text-xs sm:text-sm"
                >
                  {actionLoadingId === rejectItem.user_id ? "Menolak..." : "Tolak Presensi"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
