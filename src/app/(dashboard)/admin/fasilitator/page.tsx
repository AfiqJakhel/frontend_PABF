"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { api } from "@/lib/apiClient";

interface GedungItem {
  id: number;
  nama_gedung: string;
  jenis_penghuni: string;
  total_kamar: number;
  total_penghuni: number;
  fasilitator: {
    id: number;
    nim: string;
    nama: string;
    email?: string | null;
  } | null;
}

interface FasilitatorItem {
  id: number;
  nim: string;
  nama: string;
  nama_panggilan?: string | null;
  email?: string | null;
  asal?: string | null;
  jekel?: string | null;
  gedung_id?: number | null;
  nama_gedung?: string | null;
  jenis_penghuni?: string | null;
  created_at?: string | null;
}

interface FormState {
  nim: string;
  nama: string;
  nama_panggilan: string;
  email: string;
  asal: string;
  jekel: string;
  password: string;
  gedung_id: string;
  force_reassign: boolean;
}

const EMPTY_FORM: FormState = {
  nim: "",
  nama: "",
  nama_panggilan: "",
  email: "",
  asal: "",
  jekel: "L",
  password: "",
  gedung_id: "",
  force_reassign: false,
};

export default function AdminFasilitatorPage() {
  const [gedungList, setGedungList] = useState<GedungItem[]>([]);
  const [fasilitatorList, setFasilitatorList] = useState<FasilitatorItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [filterGedung, setFilterGedung] = useState<string>("all");
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Modal states
  const [showFormModal, setShowFormModal] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<FasilitatorItem | null>(null);
  const [formData, setFormData] = useState<FormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<FasilitatorItem | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4500);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [resGedung, resFasil] = await Promise.all([
        api.get<{ success: boolean; data: { items: GedungItem[] } }>("/api/admin/gedung"),
        api.get<{ success: boolean; data: { items: FasilitatorItem[] } }>("/api/admin/fasilitator"),
      ]);
      setGedungList(resGedung?.data?.items ?? []);
      setFasilitatorList(resFasil?.data?.items ?? []);
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal memuat data fasilitator.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<{ success: boolean; data: { items: GedungItem[] } }>("/api/admin/gedung"),
      api.get<{ success: boolean; data: { items: FasilitatorItem[] } }>("/api/admin/fasilitator"),
    ])
      .then(([resGedung, resFasil]) => {
        if (!active) return;
        setGedungList(resGedung?.data?.items ?? []);
        setFasilitatorList(resFasil?.data?.items ?? []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        showToast("error", err instanceof Error ? err.message : "Gagal memuat data fasilitator.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const filteredList = useMemo(() => {
    return fasilitatorList.filter((item) => {
      if (filterGedung === "unassigned" && item.gedung_id !== null && item.gedung_id !== undefined) {
        return false;
      }
      if (filterGedung !== "all" && filterGedung !== "unassigned") {
        if (String(item.gedung_id ?? "") !== filterGedung) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const match =
          item.nama.toLowerCase().includes(q) ||
          item.nim.toLowerCase().includes(q) ||
          (item.email || "").toLowerCase().includes(q) ||
          (item.nama_gedung || "").toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [fasilitatorList, filterGedung, searchQuery]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData(EMPTY_FORM);
    setFormError(null);
    setShowFormModal(true);
  };

  const openEditModal = (item: FasilitatorItem) => {
    setEditingItem(item);
    setFormData({
      nim: item.nim,
      nama: item.nama,
      nama_panggilan: item.nama_panggilan || "",
      email: item.email || "",
      asal: item.asal || "",
      jekel: item.jekel || "L",
      password: "",
      gedung_id: item.gedung_id ? String(item.gedung_id) : "",
      force_reassign: false,
    });
    setFormError(null);
    setShowFormModal(true);
  };

  const selectedGedungConflict = useMemo(() => {
    if (!formData.gedung_id) return null;
    const g = gedungList.find((item) => String(item.id) === formData.gedung_id);
    if (!g || !g.fasilitator) return null;
    if (editingItem && g.fasilitator.id === editingItem.id) return null;
    return g.fasilitator;
  }, [formData.gedung_id, gedungList, editingItem]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.nim.trim() || !formData.nama.trim()) {
      setFormError("Username / NIM dan Nama Lengkap wajib diisi.");
      return;
    }
    if (!editingItem && formData.password.trim().length < 6) {
      setFormError("Kata sandi wajib diisi minimal 6 karakter.");
      return;
    }
    if (editingItem && formData.password.trim() && formData.password.trim().length < 6) {
      setFormError("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (selectedGedungConflict && !formData.force_reassign) {
      setFormError(
        `Gedung ini sedang dikelola oleh ${selectedGedungConflict.nama}. Centang opsi pindahkan penugasan untuk menggantinya.`
      );
      return;
    }

    try {
      setSubmitting(true);
      const payload: Record<string, unknown> = {
        nim: formData.nim.trim(),
        nama: formData.nama.trim(),
        nama_panggilan: formData.nama_panggilan.trim() || null,
        email: formData.email.trim() || null,
        asal: formData.asal.trim() || null,
        jekel: formData.jekel || null,
        gedung_id: formData.gedung_id ? Number(formData.gedung_id) : null,
        force_reassign: formData.force_reassign,
      };
      if (formData.password.trim()) {
        payload.password = formData.password.trim();
      }

      if (editingItem) {
        await api.put(`/api/admin/fasilitator/${editingItem.id}`, payload);
        showToast("success", `Data fasilitator ${formData.nama.trim()} berhasil diperbarui.`);
      } else {
        await api.post("/api/admin/fasilitator", payload);
        showToast("success", `Fasilitator ${formData.nama.trim()} berhasil ditambahkan.`);
      }

      setShowFormModal(false);
      await loadData();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan data fasilitator.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await api.delete(`/api/admin/fasilitator/${deleteTarget.id}`);
      showToast("success", `Fasilitator ${deleteTarget.nama} berhasil dihapus.`);
      setDeleteTarget(null);
      await loadData();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal menghapus fasilitator.");
    } finally {
      setDeleting(false);
    }
  };

  const assignedGedungCount = gedungList.filter((g) => g.fasilitator !== null).length;

  return (
    <div className="flex flex-col gap-6 pb-16 w-full">
      {/* Toast Notification */}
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
          <h1 className="ui-page-title">Manajemen Fasilitator</h1>
          <p className="text-sm text-[#5e5e5e] mt-1">
            Kelola akun fasilitator dan penugasan gedung binaan pada seluruh asrama UNAND.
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
          Tambah Fasilitator
        </button>
      </div>

      {/* Ringkasan Penugasan 6 Gedung */}
      <section aria-label="Status Penugasan Gedung">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#000000]">
            Status Penugasan Gedung ({assignedGedungCount}/{gedungList.length} Terisi)
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {gedungList.map((g) => (
            <div
              key={g.id}
              className="bg-white border border-[#cccccc] rounded-xl p-4 flex flex-col gap-2 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#000000] truncate">{g.nama_gedung}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#f7f7f7] border border-[#cccccc] text-[#1a1a1a] shrink-0">
                  {g.jenis_penghuni === "P" ? "Putri" : "Putra"}
                </span>
              </div>
              <div className="text-xs text-[#5e5e5e]">
                {g.total_penghuni} Mahasiswa · {g.total_kamar} Kamar
              </div>
              <div className="pt-1 border-t border-[#f0f0f0] flex items-center justify-between gap-2">
                {g.fasilitator ? (
                  <>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#000000] truncate">
                        {g.fasilitator.nama}
                      </div>
                      <div className="text-[11px] font-mono text-[#5e5e5e]">
                        {g.fasilitator.nim}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-[#f4f9eb] text-[#000000] border border-[#b8e667] shrink-0">
                      Aktif
                    </span>
                  </>
                ) : (
                  <span className="text-xs font-medium text-[#df6500]">
                    Belum ada fasilitator ditugaskan
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 max-w-md">
          <input
            type="text"
            placeholder="Cari fasilitator (nama, username/NIM, email, gedung)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 px-3.5 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm text-[#000000] placeholder:text-[#5e5e5e] outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="admin-fasil-filter" className="text-xs font-semibold text-[#5e5e5e]">
            Filter Gedung:
          </label>
          <select
            id="admin-fasil-filter"
            value={filterGedung}
            onChange={(e) => setFilterGedung(e.target.value)}
            className="h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs sm:text-sm font-semibold text-[#000000] outline-none cursor-pointer"
          >
            <option value="all">Semua Fasilitator ({fasilitatorList.length})</option>
            <option value="unassigned">Belum Ditugaskan</option>
            {gedungList.map((g) => (
              <option key={g.id} value={String(g.id)}>
                {g.nama_gedung}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabel Fasilitator */}
      <div className="bg-white border border-[#cccccc] rounded-xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#5e5e5e]">
            Memuat daftar fasilitator...
          </div>
        ) : filteredList.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5e5e5e]">
            Tidak ada akun fasilitator yang sesuai filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f7f7f7] border-b border-[#cccccc] text-xs font-bold uppercase tracking-wider text-[#5e5e5e]">
                  <th className="py-3 px-4">Username / NIM</th>
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Gedung Binaan</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeeeee] text-sm">
                {filteredList.map((item) => (
                  <tr key={item.id} className="hover:bg-[#fafafa] transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#000000]">
                      {item.nim}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#000000]">{item.nama}</div>
                      {item.asal && (
                        <div className="text-xs text-[#5e5e5e]">Asal: {item.asal}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#1a1a1a]">
                      {item.email || <span className="text-[#757575] italic">-</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      {item.nama_gedung ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#f4f9eb] text-[#000000] border border-[#b8e667]">
                          {item.nama_gedung}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#fffbeb] text-[#df6500] border border-[#fde68a]">
                          Belum Ditugaskan
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#cccccc] hover:bg-[#f7f7f7] text-[#000000] rounded-lg cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#fecaca] hover:bg-[#fff1f2] text-[#e52020] rounded-lg cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Fasilitator */}
      {showFormModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => !submitting && setShowFormModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="fasil-modal-title"
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-[#cccccc] rounded-2xl shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#cccccc]">
              <h2 id="fasil-modal-title" className="text-lg font-bold text-[#000000]">
                {editingItem ? `Edit Fasilitator: ${editingItem.nama}` : "Tambah Fasilitator Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Username / NIM <span className="text-[#e52020]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nim}
                    onChange={(e) => setFormData({ ...formData, nim: e.target.value })}
                    placeholder="Contoh: fasil04"
                    className="w-full h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Nama Lengkap <span className="text-[#e52020]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nama}
                    onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                    placeholder="Nama lengkap fasilitator"
                    className="w-full h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="fasil@unand.ac.id"
                    className="w-full h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    value={formData.jekel}
                    onChange={(e) => setFormData({ ...formData, jekel: e.target.value })}
                    className="w-full h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Kata Sandi {editingItem ? "(Kosongkan jika tetap)" : <span className="text-[#e52020]">*</span>}
                  </label>
                  <input
                    type="password"
                    required={!editingItem}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder={editingItem ? "Isi untuk reset password" : "Minimal 6 karakter"}
                    className="w-full h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Asal Daerah
                  </label>
                  <input
                    type="text"
                    value={formData.asal}
                    onChange={(e) => setFormData({ ...formData, asal: e.target.value })}
                    placeholder="Opsional"
                    className="w-full h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#000000] mb-1">
                  Penugasan Gedung Binaan
                </label>
                <select
                  value={formData.gedung_id}
                  onChange={(e) =>
                    setFormData({ ...formData, gedung_id: e.target.value, force_reassign: false })
                  }
                  className="w-full h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm outline-none cursor-pointer"
                >
                  <option value="">-- Belum Ditugaskan ke Gedung --</option>
                  {gedungList.map((g) => (
                    <option key={g.id} value={String(g.id)}>
                      {g.nama_gedung} ({g.jenis_penghuni === "P" ? "Putri" : "Putra"})
                      {g.fasilitator ? ` — Saat ini: ${g.fasilitator.nama}` : " — Kosong"}
                    </option>
                  ))}
                </select>
              </div>

              {selectedGedungConflict && (
                <label className="flex items-start gap-2.5 p-3 bg-[#fffbeb] border border-[#fde68a] rounded-lg text-xs text-[#1a1a1a] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.force_reassign}
                    onChange={(e) =>
                      setFormData({ ...formData, force_reassign: e.target.checked })
                    }
                    className="mt-0.5 accent-[#76b900]"
                  />
                  <span>
                    Gedung ini saat ini dikelola oleh{" "}
                    <strong>{selectedGedungConflict.nama}</strong>. Centang untuk memindahkan
                    penugasan gedung ke fasilitator ini.
                  </span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#eeeeee]">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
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
                    : "Tambah Fasilitator"}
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
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-white border border-[#cccccc] rounded-2xl p-6 shadow-xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#000000]">Hapus Akun Fasilitator?</h3>
            <p className="text-sm text-[#5e5e5e] leading-relaxed">
              Akun <strong>{deleteTarget.nama}</strong> ({deleteTarget.nim}) akan dihapus permanen.
              {deleteTarget.nama_gedung
                ? ` Penugasan pada ${deleteTarget.nama_gedung} akan dikosongkan sehingga dapat diberikan ke fasilitator lain.`
                : ""}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold bg-white border border-[#cccccc] hover:bg-[#f7f7f7] rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 text-xs font-bold bg-[#e52020] hover:bg-[#b91c1c] text-white rounded-lg cursor-pointer disabled:opacity-50"
              >
                {deleting ? "Menghapus..." : "Hapus Fasilitator"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
