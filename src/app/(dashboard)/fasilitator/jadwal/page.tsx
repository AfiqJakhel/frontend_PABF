"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { api } from "@/lib/apiClient";

interface SesiItem {
  id: number;
  nama_sesi: string;
  tipe_sesi: string;
  gedung_id?: number | null;
  nama_gedung?: string | null;
  tanggal: string | null;
  waktu_mulai: string | null;
  waktu_selesai: string | null;
  status: string;
  is_aktif: boolean;
  keterangan: string | null;
  nama_fasilitator?: string | null;
}

interface ApiResponseDaftarSesi {
  items: SesiItem[];
  total: number;
  page: number;
  pages: number;
  per_page: number;
  server_time?: string;
  is_admin?: boolean;
  daftar_gedung?: Array<{ id: number; nama_gedung: string }>;
}

const PRESET_KEGIATAN = [
  "Shalat Subuh Berjamaah",
  "Shalat Maghrib Berjamaah",
  "Shalat Isya Berjamaah",
  "Kajian Rutin & Bina Karakter Mahasiswa",
  "Senam Pagi & Olahraga Asrama",
  "Piket Kebersihan Lingkungan Asrama",
  "Sosialisasi Tata Tertib & Jam Malam",
  "Tutorial & Mentoring Akademik",
  "Rapat Evaluasi Penghuni Gedung",
  "Lainnya (Ketik Manual Kegiatan)",
];

const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const NAMA_HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

// Helper untuk format string tanggal YYYY-MM-DD
function toDateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Helper untuk format label tanggal Indonesia
function formatTanggalIndo(dateStr: string): string {
  if (!dateStr) return "-";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return `${d} ${NAMA_BULAN[m - 1]} ${y}`;
}

export default function FasilitatorJadwalPage() {
  const [kegiatanList, setKegiatanList] = useState<SesiItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [serverTimeStr, setServerTimeStr] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filter tab
  const [filterTab, setFilterTab] = useState<"semua" | "akan_datang" | "selesai">("semua");

  // Modal State
  const [showModal, setShowModal] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields (Tanggal, Jam Mulai, Kegiatan, Keterangan) - Jam Selesai DIHAPUS SEPENUHNYA
  const [formTanggal, setFormTanggal] = useState<string>("");
  const [formJamMulai, setFormJamMulai] = useState<string>("");
  const [formKegiatan, setFormKegiatan] = useState<string>("");
  const [formKeterangan, setFormKeterangan] = useState<string>("");

  // UI Dropdown & Datepicker Popover State
  const [isDatePickerOpen, setIsDatePickerOpen] = useState<boolean>(false);
  const [isTimePickerOpen, setIsTimePickerOpen] = useState<boolean>(false);

  // Calendar View Month/Year State
  const [calendarViewDate, setCalendarViewDate] = useState<Date>(new Date());

  // Delete Confirm Modal State
  const [deleteTarget, setDeleteTarget] = useState<SesiItem | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const datePickerRef = useRef<HTMLDivElement>(null);
  const timePickerRef = useRef<HTMLDivElement>(null);

  // Fetch daftar jadwal
  const fetchJadwal = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const res = await api.get<{ success: boolean; data: ApiResponseDaftarSesi }>(
        "/api/fasil/sesi?tipe_sesi=kegiatan&per_page=50"
      );
      if (res?.data?.items) {
        setKegiatanList(res.data.items);
      }
      if (res?.data?.server_time) {
        setServerTimeStr(res.data.server_time);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memuat jadwal kegiatan.";
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJadwal();
  }, [fetchJadwal]);

  // Click outside listener untuk menutup popover
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target as Node)) {
        setIsDatePickerOpen(false);
      }
      if (timePickerRef.current && !timePickerRef.current.contains(event.target as Node)) {
        setIsTimePickerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Waktu server sekarang
  const currentServerDate = serverTimeStr ? new Date(serverTimeStr) : new Date();
  const todayStr = toDateString(currentServerDate);

  // Cek apakah tanggal yang dipilih adalah hari ini
  const isSelectedDateToday = formTanggal === todayStr;

  // Hitung jam & menit sekarang untuk validasi "Hari ini"
  const currentHour = currentServerDate.getHours();
  const currentMinute = currentServerDate.getMinutes();
  const currentTimeTotalMinutes = currentHour * 60 + currentMinute;

  // Validasi apakah slot jam tertentu sudah lewat jika tanggal = hari ini
  const isTimeSlotPast = (timeStr: string): boolean => {
    if (!isSelectedDateToday) return false;
    const [h, m] = timeStr.split(":").map(Number);
    if (isNaN(h) || isNaN(m)) return false;
    const slotMinutes = h * 60 + m;
    return slotMinutes <= currentTimeTotalMinutes;
  };

  // Daftar opsi slot waktu (kelipatan 30 menit dari 05:00 hingga 23:30)
  const TIME_SLOTS: string[] = [];
  for (let h = 5; h <= 23; h++) {
    const hh = String(h).padStart(2, "0");
    TIME_SLOTS.push(`${hh}:00`);
    TIME_SLOTS.push(`${hh}:30`);
  }

  // Buka modal tambah jadwal
  const handleOpenAddModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormTanggal("");
    setFormJamMulai("");
    setFormKegiatan("");
    setFormKeterangan("");
    setFormError(null);
    setCalendarViewDate(new Date(currentServerDate));
    setShowModal(true);
  };

  // Buka modal edit jadwal
  const handleOpenEditModal = (item: SesiItem) => {
    if (item.waktu_mulai) {
      const scheduleTime = new Date(item.waktu_mulai);
      if (scheduleTime <= currentServerDate) {
        alert("Jadwal yang sudah berlalu tidak dapat diedit.");
        return;
      }
    }

    setIsEditing(true);
    setEditingId(item.id);
    const dateStr = item.tanggal || (item.waktu_mulai ? item.waktu_mulai.slice(0, 10) : "");
    setFormTanggal(dateStr);

    let jamStr = "";
    if (item.waktu_mulai) {
      const d = new Date(item.waktu_mulai);
      jamStr = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    }
    setFormJamMulai(jamStr);
    setFormKegiatan(item.nama_sesi || "");
    setFormKeterangan(item.keterangan || "");
    setFormError(null);
    if (dateStr) {
      setCalendarViewDate(new Date(dateStr));
    }
    setShowModal(true);
  };

  // Handler simpan jadwal (Create / Update)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // 1. Validasi Tanggal
    if (!formTanggal) {
      setFormError("Silakan pilih tanggal kegiatan.");
      return;
    }
    if (formTanggal < todayStr) {
      setFormError("Tanggal kegiatan tidak boleh berada di masa lalu.");
      return;
    }

    // 2. Validasi Jam Mulai
    if (!formJamMulai) {
      setFormError("Silakan pilih jam mulai kegiatan.");
      return;
    }
    if (isSelectedDateToday && isTimeSlotPast(formJamMulai)) {
      setFormError("Jam mulai harus berada di masa depan dari waktu sekarang.");
      return;
    }

    // 3. Validasi Kegiatan
    const finalKegiatan = formKegiatan.trim();
    if (!finalKegiatan) {
      setFormError("Silakan masukkan nama kegiatan.");
      return;
    }

    // 4. Verifikasi tanggal + jam mulai > currentServerDateTime
    const chosenDateTime = new Date(`${formTanggal}T${formJamMulai}:00`);
    if (chosenDateTime <= currentServerDate) {
      setFormError("Jadwal tidak dapat dibuat karena waktu yang dipilih sudah berlalu.");
      return;
    }

    try {
      setSubmitting(true);
      const payload: Record<string, unknown> = {
        nama_sesi: finalKegiatan,
        tipe_sesi: "kegiatan",
        tanggal: formTanggal,
        jam_mulai: formJamMulai,
        keterangan: formKeterangan.trim() || null,
      };

      if (isEditing && editingId) {
        await api.put(`/api/fasil/sesi/${editingId}`, {
          nama_sesi: finalKegiatan,
          tanggal: formTanggal,
          jam_mulai: formJamMulai,
          keterangan: formKeterangan.trim() || null,
        });
        setSuccessMessage("Jadwal kegiatan berhasil diperbarui.");
      } else {
        await api.post("/api/fasil/sesi", payload);
        setSuccessMessage("Jadwal kegiatan berhasil dibuat.");
      }

      setShowModal(false);
      fetchJadwal();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan jadwal kegiatan.";
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Handler Hapus Jadwal
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await api.delete(`/api/fasil/sesi/${deleteTarget.id}`);
      setSuccessMessage("Jadwal kegiatan berhasil dihapus.");
      setDeleteTarget(null);
      fetchJadwal();
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Gagal menghapus jadwal.");
    } finally {
      setDeleting(false);
    }
  };

  // Logika Render Kalender Custom Datepicker
  const year = calendarViewDate.getFullYear();
  const month = calendarViewDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  const handlePrevMonth = () => {
    setCalendarViewDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCalendarViewDate(new Date(year, month + 1, 1));
  };

  const handleSelectDate = (d: number) => {
    const selected = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    if (selected < todayStr) return;

    setFormTanggal(selected);
    setIsDatePickerOpen(false);

    if (selected === todayStr && formJamMulai && isTimeSlotPast(formJamMulai)) {
      setFormJamMulai("");
    }
  };

  // Filter daftar kegiatan sesuai tab
  const filteredKegiatan = kegiatanList.filter((item) => {
    const isPast = item.waktu_mulai ? new Date(item.waktu_mulai) <= currentServerDate : false;
    if (filterTab === "akan_datang") return !isPast && item.status !== "ditutup";
    if (filterTab === "selesai") return isPast || item.status === "ditutup";
    return true;
  });

  return (
    <div className="w-full min-h-screen flex flex-col gap-6 pb-12 text-[#1a1a1a]">
      {/* ── Header Responsif & Full Width Device ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#cccccc] pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-6 bg-[#76b900] rounded-full inline-block" />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#000000]">
              Jadwal Kegiatan Asrama
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="h-[42px] px-5 bg-[#76b900] hover:bg-[#5a8d00] text-[#000000] font-bold text-sm rounded-lg transition-all shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer self-start sm:self-auto border border-[#76b900]"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
          </svg>
          Tambah Jadwal
        </button>
      </div>

      {/* ── Feedback Banners ── */}
      {successMessage && (
        <div className="bg-[#f4f9eb] border border-[#b8e667] text-[#000000] p-3.5 text-sm rounded-lg flex items-center justify-between shadow-xs">
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-xs text-[#000000] hover:underline font-bold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="bg-[#fff1f2] border border-[#fecaca] text-[#e52020] p-3.5 text-sm rounded-lg flex items-center justify-between shadow-xs">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-xs text-[#e52020] hover:underline font-bold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* ── Filter Tab Strip Responsif ── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none border-b border-[#cccccc]">
        <button
          type="button"
          onClick={() => setFilterTab("semua")}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all shrink-0 cursor-pointer ${
            filterTab === "semua"
              ? "bg-[#000000] text-[#ffffff] shadow-xs"
              : "bg-[#f7f7f7] text-[#5e5e5e] hover:bg-[#cccccc]"
          }`}
        >
          Semua Jadwal ({kegiatanList.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterTab("akan_datang")}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all shrink-0 cursor-pointer ${
            filterTab === "akan_datang"
              ? "bg-[#000000] text-[#ffffff] shadow-xs"
              : "bg-[#f7f7f7] text-[#5e5e5e] hover:bg-[#cccccc]"
          }`}
        >
          Akan Datang
        </button>
        <button
          type="button"
          onClick={() => setFilterTab("selesai")}
          className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all shrink-0 cursor-pointer ${
            filterTab === "selesai"
              ? "bg-[#000000] text-[#ffffff] shadow-xs"
              : "bg-[#f7f7f7] text-[#5e5e5e] hover:bg-[#cccccc]"
          }`}
        >
          Selesai / Berlalu
        </button>
      </div>

      {/* ── Loading / Empty State Sesuai Verifikasi Presensi ── */}
      {loading ? (
        <div className="py-16 text-center">
          <div className="w-6 h-6 border-2 border-[#000000] border-t-[#76b900] rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs font-mono uppercase tracking-wider text-[#757575]">
            Memuat daftar jadwal kegiatan...
          </p>
        </div>
      ) : filteredKegiatan.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm font-semibold text-[#000000]">
            Tidak ada jadwal kegiatan asrama yang ditemukan.
          </p>
        </div>
      ) : (
        /* Jika ada data: Render Tabel Responsif */
        <div className="bg-[#ffffff] border border-[#cccccc] rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[640px]">
              <thead className="bg-[#f7f7f7] text-[#5e5e5e] border-b border-[#cccccc] text-xs font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Nama Kegiatan</th>
                  <th className="px-5 py-3.5">Waktu Kegiatan</th>
                  <th className="px-5 py-3.5">Lokasi / Keterangan</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f7f7f7]">
                {filteredKegiatan.map((item) => {
                  const scheduleDate = item.tanggal
                    ? formatTanggalIndo(item.tanggal)
                    : item.waktu_mulai
                    ? formatTanggalIndo(item.waktu_mulai.slice(0, 10))
                    : "-";

                  let jamMulaiStr = "-";
                  if (item.waktu_mulai) {
                    const d = new Date(item.waktu_mulai);
                    jamMulaiStr = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} WIB`;
                  }

                  const isPast = item.waktu_mulai ? new Date(item.waktu_mulai) <= currentServerDate : false;
                  const isClosed = item.status === "ditutup";
                  const isGlobalAdmin = item.gedung_id === null || item.gedung_id === undefined;

                  return (
                    <tr key={item.id} className="hover:bg-[#f7f7f7] transition-colors">
                      <td className="px-5 py-4 font-semibold text-[#000000]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-[#76b900] shrink-0" />
                          <span>{item.nama_sesi}</span>
                          {isGlobalAdmin && (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-[#000000] text-[#76b900]">
                              Global (Admin)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-[#000000] text-xs sm:text-sm">
                          {scheduleDate}
                        </div>
                        {/* HANYA JAM MULAI - Jam Selesai Dihapus Sepenuhnya */}
                        <div className="text-xs text-[#5e5e5e] font-mono mt-0.5">
                          Jam Mulai: <span className="font-semibold text-[#000000]">{jamMulaiStr}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-[#5e5e5e] text-xs sm:text-sm">
                        {item.keterangan || "-"}
                      </td>
                      <td className="px-5 py-4">
                        {isPast || isClosed ? (
                          <span className="inline-block px-2.5 py-1 text-xs font-semibold rounded-full bg-[#f7f7f7] text-[#5e5e5e] border border-[#cccccc]">
                            Selesai
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-1 text-xs font-semibold rounded-full bg-[#f4f9eb] text-[#000000] border border-[#b8e667]">
                            Akan Datang
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {isGlobalAdmin ? (
                          <span className="text-xs text-[#757575] italic">
                            Dikelola Admin
                          </span>
                        ) : (
                          <div className="flex items-center justify-end gap-3">
                            <button
                              type="button"
                              disabled={isPast || isClosed}
                              onClick={() => handleOpenEditModal(item)}
                              title={isPast || isClosed ? "Jadwal yang sudah berlalu tidak dapat diedit" : "Edit Jadwal"}
                              className={`text-xs font-semibold transition-colors ${
                                isPast || isClosed
                                  ? "text-[#757575] cursor-not-allowed opacity-50"
                                  : "text-[#000000] hover:text-[#76b900] cursor-pointer underline"
                              }`}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="text-xs font-semibold text-[#e52020] hover:text-[#e52020] cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── MODAL TAMBAH / EDIT JADWAL (TIDAK TERLALU KOTAK, RESPONSIF) ── */}
      {showModal && (
        <div className="fixed inset-0 bg-[#000000]/50 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-[#ffffff] border border-[#cccccc] rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#cccccc] pb-3.5 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#76b900]" />
                <h3 className="text-base sm:text-lg font-bold text-[#000000]">
                  {isEditing ? "Edit Jadwal Kegiatan" : "Tambah Jadwal Kegiatan"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5e5e5e] hover:text-[#000000] hover:bg-[#f7f7f7] transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="mb-4 bg-[#fff1f2] border border-[#fecaca] text-[#e52020] p-3 text-xs font-medium rounded-lg">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* ── 1. CUSTOM DATEPICKER (ROUNDED-LG) ── */}
              <div className="relative" ref={datePickerRef}>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1a1a1a] mb-1.5">
                  Tanggal Kegiatan <span className="text-[#e52020]">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsDatePickerOpen(!isDatePickerOpen);
                    setIsTimePickerOpen(false);
                  }}
                  className={`w-full h-[42px] px-3.5 bg-[#ffffff] border text-left flex items-center justify-between text-sm rounded-lg transition-all cursor-pointer ${
                    isDatePickerOpen ? "border-[#76b900] ring-2 ring-[#76b900]/20" : "border-[#cccccc] hover:border-[#757575]"
                  }`}
                >
                  <span className={formTanggal ? "text-[#000000] font-medium" : "text-[#757575]"}>
                    {formTanggal ? formatTanggalIndo(formTanggal) : "Pilih Tanggal Kegiatan"}
                  </span>
                  <svg className="w-4 h-4 text-[#5e5e5e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </button>

                {/* Popover Kalender */}
                {isDatePickerOpen && (
                  <div className="absolute top-[100%] left-0 mt-1 w-full bg-[#ffffff] border border-[#cccccc] rounded-xl p-3.5 z-30 shadow-xl">
                    {/* Header Bulan & Tahun */}
                    <div className="flex items-center justify-between border-b border-[#cccccc] pb-2.5 mb-2.5">
                      <span className="font-bold text-xs sm:text-sm text-[#000000]">
                        {NAMA_BULAN[month]} {year}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handlePrevMonth}
                          className="w-7 h-7 flex items-center justify-center text-[#000000] hover:bg-[#f7f7f7] border border-[#cccccc] rounded-md text-xs font-bold cursor-pointer"
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          onClick={handleNextMonth}
                          className="w-7 h-7 flex items-center justify-center text-[#000000] hover:bg-[#f7f7f7] border border-[#cccccc] rounded-md text-xs font-bold cursor-pointer"
                        >
                          ▶
                        </button>
                      </div>
                    </div>

                    {/* Hari Grid */}
                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#5e5e5e] mb-1">
                      {NAMA_HARI.map((h) => (
                        <div key={h} className="py-1">
                          {h}
                        </div>
                      ))}
                    </div>

                    {/* Tanggal Grid */}
                    <div className="grid grid-cols-7 gap-1 text-center text-xs">
                      {Array.from({ length: firstDayIndex }).map((_, idx) => (
                        <div key={`blank-${idx}`} className="p-2" />
                      ))}

                      {Array.from({ length: daysInMonth }).map((_, idx) => {
                        const dayNum = idx + 1;
                        const dateFormatted = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
                        const isPast = dateFormatted < todayStr;
                        const isToday = dateFormatted === todayStr;
                        const isSelected = dateFormatted === formTanggal;

                        return (
                          <button
                            key={`day-${dayNum}`}
                            type="button"
                            disabled={isPast}
                            onClick={() => handleSelectDate(dayNum)}
                            className={`p-2 font-medium rounded-lg transition-colors text-center ${
                              isSelected
                                ? "bg-[#76b900] text-[#000000] font-bold shadow-xs"
                                : isPast
                                ? "text-[#cccccc] bg-[#f7f7f7] cursor-not-allowed pointer-events-none"
                                : isToday
                                ? "border border-[#76b900] text-[#000000] font-bold hover:bg-[#f7f7f7] cursor-pointer"
                                : "text-[#000000] hover:bg-[#f7f7f7] cursor-pointer"
                            }`}
                          >
                            {dayNum}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 pt-2 border-t border-[#cccccc] flex items-center justify-between text-[11px] text-[#5e5e5e]">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 border border-[#76b900] rounded-xs inline-block" /> Hari ini
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-[#f7f7f7] border border-[#cccccc] rounded-xs inline-block" /> Tanggal lampau
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* ── 2. JAM MULAI (HANYA JAM MULAI, JAM SELESAI DIHAPUS) ── */}
              <div className="relative" ref={timePickerRef}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#1a1a1a]">
                    Jam Mulai <span className="text-[#e52020]">*</span>
                  </label>
                  {isSelectedDateToday && (
                    <span className="text-[11px] text-[#e52020] font-medium">
                      *Jam lampau dinonaktifkan untuk hari ini
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsTimePickerOpen(!isTimePickerOpen);
                    setIsDatePickerOpen(false);
                  }}
                  className={`w-full h-[42px] px-3.5 bg-[#ffffff] border text-left flex items-center justify-between text-sm rounded-lg transition-all cursor-pointer ${
                    isTimePickerOpen ? "border-[#76b900] ring-2 ring-[#76b900]/20" : "border-[#cccccc] hover:border-[#757575]"
                  }`}
                >
                  <span className={formJamMulai ? "text-[#000000] font-bold font-mono" : "text-[#757575]"}>
                    {formJamMulai ? `${formJamMulai} WIB` : "Pilih Jam Mulai"}
                  </span>
                  <svg className="w-4 h-4 text-[#5e5e5e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </button>

                {/* Popover Slot Waktu */}
                {isTimePickerOpen && (
                  <div className="absolute top-[100%] left-0 mt-1 w-full bg-[#ffffff] border border-[#cccccc] rounded-xl p-3 z-30 shadow-xl">
                    <div className="flex items-center justify-between border-b border-[#cccccc] pb-2 mb-2">
                      <span className="text-xs font-bold text-[#000000]">
                        Pilih Slot Jam Mulai
                      </span>
                      <span className="text-[11px] text-[#5e5e5e]">
                        {isSelectedDateToday ? "Hari ini (dibatasi)" : "Masa Depan (semua aktif)"}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[180px] overflow-y-auto p-1">
                      {TIME_SLOTS.map((slot) => {
                        const isPast = isTimeSlotPast(slot);
                        const isSelected = formJamMulai === slot;

                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={isPast}
                            onClick={() => {
                              setFormJamMulai(slot);
                              setIsTimePickerOpen(false);
                            }}
                            className={`py-1.5 px-1 text-center font-mono text-xs rounded-lg transition-colors ${
                              isSelected
                                ? "bg-[#76b900] text-[#000000] font-bold shadow-xs"
                                : isPast
                                ? "bg-[#f7f7f7] text-[#cccccc] cursor-not-allowed border border-[#f7f7f7]"
                                : "bg-[#ffffff] text-[#000000] hover:bg-[#f7f7f7] border border-[#cccccc] cursor-pointer"
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* ── 3. INPUT MANUAL KEGIATAN ASRAMA (TANPA POPUP SCROLLBAR) ── */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1a1a1a] mb-1.5">
                  Kegiatan Asrama <span className="text-[#e52020]">*</span>
                </label>
                <input
                  type="text"
                  required
                  list="kegiatan-preset-list"
                  value={formKegiatan}
                  onChange={(e) => setFormKegiatan(e.target.value)}
                  placeholder="Ketik nama kegiatan asrama (misal: Apel Malam, Senam Pagi, dll.)..."
                  className="w-full h-[42px] px-3.5 text-sm bg-[#ffffff] border border-[#cccccc] rounded-lg focus:outline-none focus:border-[#76b900] focus:ring-2 focus:ring-[#76b900]/20 text-[#000000] placeholder-[#757575]"
                />
                <datalist id="kegiatan-preset-list">
                  {PRESET_KEGIATAN.filter((k) => !k.includes("Lainnya")).map((kegiatan) => (
                    <option key={kegiatan} value={kegiatan} />
                  ))}
                </datalist>
              </div>

              {/* ── 4. LOKASI / KETERANGAN (OPSIONAL) ── */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1a1a1a] mb-1.5">
                  Lokasi / Keterangan (Opsional)
                </label>
                <input
                  type="text"
                  value={formKeterangan}
                  onChange={(e) => setFormKeterangan(e.target.value)}
                  placeholder="Misal: Masjid Asrama Unand / Aula Utama"
                  className="w-full h-[42px] px-3.5 text-sm bg-[#ffffff] border border-[#cccccc] rounded-lg focus:outline-none focus:border-[#76b900] focus:ring-2 focus:ring-[#76b900]/20"
                />
              </div>

              {/* ── Action Buttons ── */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#cccccc] mt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="h-[42px] px-5 bg-transparent border border-[#cccccc] hover:bg-[#f7f7f7] text-[#1a1a1a] font-semibold text-sm rounded-lg cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-[42px] px-6 bg-[#76b900] hover:bg-[#5a8d00] text-[#000000] font-bold text-sm rounded-lg transition-all shadow-sm hover:shadow border border-[#76b900] cursor-pointer"
                >
                  {submitting ? "Menyimpan..." : isEditing ? "Simpan Perubahan" : "Simpan Jadwal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL KONFIRMASI HAPUS (ROUNDED-2XL) ── */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-[#000000]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-[#ffffff] border border-[#cccccc] rounded-2xl max-w-sm w-full p-5 shadow-xl">
            <div className="flex items-center gap-2 border-b border-[#cccccc] pb-3 mb-3">
              <span className="w-2.5 h-2.5 rounded-full bg-[#e52020]" />
              <h4 className="text-base font-bold text-[#000000]">Hapus Jadwal Kegiatan</h4>
            </div>
            <p className="text-xs sm:text-sm text-[#5e5e5e] leading-relaxed mb-4">
              Apakah Anda yakin ingin menghapus kegiatan{" "}
              <span className="font-bold text-[#000000]">&quot;{deleteTarget.nama_sesi}&quot;</span>? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-[38px] px-4 border border-[#cccccc] hover:bg-[#f7f7f7] text-[#1a1a1a] text-xs font-semibold rounded-lg cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="h-[38px] px-4 bg-[#e52020] hover:bg-[#e52020] text-[#ffffff] text-xs font-bold rounded-lg cursor-pointer transition-colors"
              >
                {deleting ? "Menghapus..." : "Ya, Hapus Jadwal"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
