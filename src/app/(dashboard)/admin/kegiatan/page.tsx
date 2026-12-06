"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { api } from "@/lib/apiClient";

interface KegiatanGlobalItem {
  id: number;
  nama_sesi: string;
  tipe_sesi: string;
  tanggal: string | null;
  waktu_mulai: string | null;
  waktu_selesai: string | null;
  status: string;
  is_aktif: boolean;
  keterangan: string | null;
  nama_fasilitator?: string | null;
  total_hadir?: number;
}

interface KegiatanListResponse {
  items: KegiatanGlobalItem[];
  total: number;
  server_time?: string;
}

const PRESET_KEGIATAN_GLOBAL = [
  "Apel Akbar Seluruh Penghuni Asrama UNAND",
  "Kajian Umum & Bina Karakter Lintas Gedung",
  "Senam Pagi Bersama Seluruh Asrama",
  "Gotong Royong Kebersihan Kawasan Asrama",
  "Sosialisasi Peraturan & Tata Tertib Asrama UNAND",
  "Rapat Koordinasi Umum Penghuni Asrama",
];

function toDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatTanggalIndo(dateStr: string | null): string {
  if (!dateStr) return "-";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatJamRange(mulaiIso: string | null, selesaiIso: string | null): string {
  const toHM = (iso: string | null) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };
  const s = toHM(mulaiIso);
  const e = toHM(selesaiIso);
  if (s && e) return `${s} - ${e} WIB`;
  if (s) return `${s} WIB`;
  return "-";
}

export default function AdminKegiatanPage() {
  const [kegiatanList, setKegiatanList] = useState<KegiatanGlobalItem[]>([]);
  const [serverTimeStr, setServerTimeStr] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [filterTab, setFilterTab] = useState<"semua" | "aktif" | "akan_datang" | "selesai">("semua");
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Modal state
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<KegiatanGlobalItem | null>(null);
  const [formNama, setFormNama] = useState<string>("");
  const [formTanggal, setFormTanggal] = useState<string>("");
  const [formJamMulai, setFormJamMulai] = useState<string>("");
  const [formJamSelesai, setFormJamSelesai] = useState<string>("");
  const [formKeterangan, setFormKeterangan] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [deleteTarget, setDeleteTarget] = useState<KegiatanGlobalItem | null>(null);
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4500);
  }, []);

  const loadKegiatan = useCallback(async () => {
    try {
      const res = await api.get<{ success: boolean; data: KegiatanListResponse }>(
        "/api/admin/kegiatan?per_page=100"
      );
      setKegiatanList(res?.data?.items ?? []);
      if (res?.data?.server_time) setServerTimeStr(res.data.server_time);
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal memuat daftar kegiatan global.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    api
      .get<{ success: boolean; data: KegiatanListResponse }>("/api/admin/kegiatan?per_page=100")
      .then((res) => {
        if (!active) return;
        setKegiatanList(res?.data?.items ?? []);
        if (res?.data?.server_time) setServerTimeStr(res.data.server_time);
      })
      .catch((err: unknown) => {
        if (!active) return;
        showToast("error", err instanceof Error ? err.message : "Gagal memuat daftar kegiatan global.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const nowDate = useMemo(
    () => (serverTimeStr ? new Date(serverTimeStr) : new Date()),
    [serverTimeStr]
  );
  const todayStr = toDateInput(nowDate);

  const getStatusInfo = useCallback(
    (item: KegiatanGlobalItem) => {
      const start = item.waktu_mulai ? new Date(item.waktu_mulai) : null;
      const end = item.waktu_selesai ? new Date(item.waktu_selesai) : null;
      if (item.status === "ditutup") {
        return { key: "selesai", label: "Ditutup", badge: "bg-[#f7f7f7] text-[#5e5e5e] border-[#cccccc]" };
      }
      if (end && nowDate > end) {
        return { key: "selesai", label: "Selesai", badge: "bg-[#f7f7f7] text-[#5e5e5e] border-[#cccccc]" };
      }
      if (item.is_aktif || (start && nowDate >= start && (!end || nowDate <= end))) {
        return { key: "aktif", label: "Berlangsung", badge: "bg-[#f4f9eb] text-[#000000] border-[#b8e667]" };
      }
      if (start && nowDate < start) {
        return { key: "akan_datang", label: "Akan Datang", badge: "bg-[#fffbeb] text-[#df6500] border-[#fde68a]" };
      }
      return { key: "selesai", label: "Selesai", badge: "bg-[#f7f7f7] text-[#5e5e5e] border-[#cccccc]" };
    },
    [nowDate]
  );

  const filteredItems = useMemo(() => {
    if (filterTab === "semua") return kegiatanList;
    return kegiatanList.filter((item) => getStatusInfo(item).key === filterTab);
  }, [kegiatanList, filterTab, getStatusInfo]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormNama("");
    setFormTanggal(todayStr);
    setFormJamMulai("19:30");
    setFormJamSelesai("");
    setFormKeterangan("");
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = (item: KegiatanGlobalItem) => {
    setEditingItem(item);
    setFormNama(item.nama_sesi || "");
    setFormTanggal(item.tanggal || (item.waktu_mulai ? item.waktu_mulai.slice(0, 10) : todayStr));
    if (item.waktu_mulai) {
      const d = new Date(item.waktu_mulai);
      setFormJamMulai(
        `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
      );
    } else {
      setFormJamMulai("");
    }
    if (item.waktu_selesai) {
      const d = new Date(item.waktu_selesai);
      setFormJamSelesai(
        `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
      );
    } else {
      setFormJamSelesai("");
    }
    setFormKeterangan(item.keterangan || "");
    setFormError(null);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formNama.trim()) {
      setFormError("Nama kegiatan wajib diisi.");
      return;
    }
    if (!formTanggal || !formJamMulai) {
      setFormError("Tanggal dan jam mulai wajib diisi.");
      return;
    }
    if (formJamSelesai && formJamSelesai <= formJamMulai) {
      setFormError("Jam selesai harus lebih besar dari jam mulai.");
      return;
    }

    try {
      setSubmitting(true);
      const payload: Record<string, unknown> = {
        nama_sesi: formNama.trim(),
        tanggal: formTanggal,
        jam_mulai: formJamMulai,
        keterangan: formKeterangan.trim() || null,
      };
      if (formJamSelesai) {
        payload.jam_selesai = formJamSelesai;
      }

      if (editingItem) {
        await api.put(`/api/admin/kegiatan/${editingItem.id}`, payload);
        showToast("success", "Kegiatan global berhasil diperbarui.");
      } else {
        await api.post("/api/admin/kegiatan", payload);
        showToast(
          "success",
          "Kegiatan global dibuat dan otomatis masuk ke seluruh mahasiswa semua gedung."
        );
      }

      setShowModal(false);
      await loadKegiatan();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan kegiatan global.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTutup = async (item: KegiatanGlobalItem) => {
    try {
      setActionBusyId(item.id);
      await api.patch(`/api/admin/kegiatan/${item.id}/tutup`, {});
      showToast("success", `Kegiatan "${item.nama_sesi}" telah ditutup.`);
      await loadKegiatan();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal menutup kegiatan.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setActionBusyId(deleteTarget.id);
      await api.delete(`/api/admin/kegiatan/${deleteTarget.id}`);
      showToast("success", `Kegiatan "${deleteTarget.nama_sesi}" berhasil dihapus.`);
      setDeleteTarget(null);
      await loadKegiatan();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal menghapus kegiatan.");
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-16 w-full">
      {/* Toast */}
      {notification && (
        <div
          role="status"
          className={`fixed top-4 right-4 z-50 px-4 py-3 border text-xs sm:text-sm font-semibold rounded-lg shadow-sm ${
            notification.type === "success"
              ? "bg-[#f4f9eb] text-[#000000] border-[#b8e667]"
              : "bg-[#fff1f2] text-[#e52020] border-[#fecaca]"
          }`}
        >
          {notification.message}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#cccccc]">
        <div>
          <h1 className="ui-page-title">Manajemen Kegiatan Global</h1>
          <p className="text-sm text-[#5e5e5e] mt-1">
            Jadwalkan kegiatan asrama tingkat pusat yang otomatis masuk ke seluruh mahasiswa tanpa batasan gedung.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="h-[42px] px-5 bg-[#76b900] hover:bg-[#5a8d00] text-[#000000] font-bold text-sm rounded-lg transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer self-start md:self-auto"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
          </svg>
          Buat Kegiatan Global
        </button>
      </div>

      {/* Info Banner */}
      <div className="p-4 bg-[#f4f9eb] border border-[#b8e667] rounded-xl text-xs sm:text-sm text-[#1a1a1a] flex items-start gap-3">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#76b900] text-[#000000] font-bold text-xs shrink-0">
          i
        </span>
        <div>
          <strong className="text-[#000000]">Cakupan Seluruh Asrama (Global):</strong> Setiap
          kegiatan yang dibuat oleh Administrator tidak terikat pada satu gedung tertentu — otomatis
          tampil di Dashboard &amp; halaman Ambil Presensi seluruh mahasiswa (Putra A/B/C &amp; Putri
          A/B/C).
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="border-b border-[#cccccc] flex items-center gap-6 overflow-x-auto">
        {[
          { key: "semua", label: "Semua Kegiatan" },
          { key: "aktif", label: "Berlangsung" },
          { key: "akan_datang", label: "Akan Datang" },
          { key: "selesai", label: "Selesai / Ditutup" },
        ].map((tab) => {
          const active = filterTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterTab(tab.key as typeof filterTab)}
              className={`h-11 border-b-2 text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? "border-[#76b900] text-[#76b900]"
                  : "border-transparent text-[#5e5e5e] hover:text-[#000000]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Daftar Kegiatan */}
      <div className="bg-white border border-[#cccccc] rounded-xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#5e5e5e]">
            Memuat daftar kegiatan global...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5e5e5e]">
            Belum ada kegiatan global pada kategori ini. Klik &quot;Buat Kegiatan Global&quot; untuk menambahkan.
          </div>
        ) : (
          <div className="divide-y divide-[#eeeeee]">
            {filteredItems.map((item) => {
              const st = getStatusInfo(item);
              const isBusy = actionBusyId === item.id;
              return (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#fafafa] transition-colors"
                >
                  <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[#000000]">{item.nama_sesi}</h3>
                      <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-[#000000] text-[#76b900]">
                        Global · Semua Gedung
                      </span>
                      <span className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${st.badge}`}>
                        {st.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5e5e5e]">
                      <span>{formatTanggalIndo(item.tanggal)}</span>
                      <span className="font-mono font-semibold text-[#1a1a1a]">
                        {formatJamRange(item.waktu_mulai, item.waktu_selesai)}
                      </span>
                      <span>
                        Peserta Hadir (Semua Gedung):{" "}
                        <strong className="text-[#000000]">{item.total_hadir ?? 0}</strong>
                      </span>
                    </div>

                    {item.keterangan && (
                      <p className="text-xs text-[#5e5e5e] leading-relaxed">{item.keterangan}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.status !== "ditutup" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEditModal(item)}
                        className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#cccccc] hover:bg-[#f7f7f7] text-[#000000] rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        Edit
                      </button>
                    )}
                    {item.status === "aktif" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTutup(item)}
                        className="px-3 py-1.5 text-xs font-semibold bg-[#fffbeb] border border-[#fde68a] hover:bg-[#fef3c7] text-[#df6500] rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        Tutup Sesi
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(item)}
                      className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#fecaca] hover:bg-[#fff1f2] text-[#e52020] rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Kegiatan Global */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => !submitting && setShowModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="kegiatan-modal-title"
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-[#cccccc] rounded-2xl shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#cccccc]">
              <h2 id="kegiatan-modal-title" className="text-lg font-bold text-[#000000]">
                {editingItem ? "Edit Kegiatan Global" : "Buat Kegiatan Global Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                disabled={submitting}
                className="text-sm font-semibold text-[#5e5e5e] hover:text-[#000000] cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              {formError && (
                <div role="alert" className="p-3 bg-[#fff1f2] border border-[#fecaca] text-[#e52020] text-xs font-medium rounded-lg">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#000000] mb-1">
                  Nama Kegiatan <span className="text-[#e52020]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  placeholder="Contoh: Apel Akbar Seluruh Penghuni Asrama"
                  className="w-full h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {PRESET_KEGIATAN_GLOBAL.slice(0, 3).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFormNama(preset)}
                      className="text-[11px] px-2 py-1 rounded-md bg-[#f7f7f7] hover:bg-[#f4f9eb] border border-[#cccccc] text-[#1a1a1a] cursor-pointer"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Tanggal <span className="text-[#e52020]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formTanggal}
                    onChange={(e) => setFormTanggal(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Jam Mulai (WIB) <span className="text-[#e52020]">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={formJamMulai}
                    onChange={(e) => setFormJamMulai(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Jam Selesai (Opsional)
                  </label>
                  <input
                    type="time"
                    value={formJamSelesai}
                    onChange={(e) => setFormJamSelesai(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#000000] mb-1">
                  Keterangan / Lokasi Kumpul
                </label>
                <textarea
                  rows={3}
                  value={formKeterangan}
                  onChange={(e) => setFormKeterangan(e.target.value)}
                  placeholder="Contoh: Wajib bagi seluruh penghuni asrama putra & putri di Lapangan Utama."
                  className="w-full p-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#eeeeee]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold bg-white border border-[#cccccc] hover:bg-[#f7f7f7] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-bold bg-[#76b900] hover:bg-[#5a8d00] text-[#000000] rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? "Menyimpan..."
                    : editingItem
                    ? "Simpan Perubahan"
                    : "Publikasikan ke Semua Mahasiswa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => actionBusyId === null && setDeleteTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-white border border-[#cccccc] rounded-2xl p-6 shadow-xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#000000]">Hapus Kegiatan Global?</h3>
            <p className="text-sm text-[#5e5e5e]">
              Jadwal <strong>{deleteTarget.nama_sesi}</strong> akan dihapus dari daftar kegiatan
              seluruh mahasiswa.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={actionBusyId !== null}
                className="px-4 py-2 text-xs font-semibold bg-white border border-[#cccccc] hover:bg-[#f7f7f7] rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={actionBusyId !== null}
                className="px-4 py-2 text-xs font-bold bg-[#e52020] hover:bg-[#b91c1c] text-white rounded-lg cursor-pointer disabled:opacity-50"
              >
                {actionBusyId !== null ? "Menghapus..." : "Hapus Kegiatan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
