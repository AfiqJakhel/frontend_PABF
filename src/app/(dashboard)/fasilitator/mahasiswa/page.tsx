"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { api } from "@/lib/apiClient";

interface KamarItem {
  id: number;
  nomor_kamar: string;
  lantai: number;
  kapasitas?: number;
  total_penghuni: number;
  sisa_slot?: number;
  is_penuh?: boolean;
}

interface GedungData {
  id: number | null;
  nama_gedung: string;
  jenis_penghuni?: string | null;
  kapasitas_maksimal_gedung?: number;
  total_kamar: number;
  total_penghuni?: number;
  sisa_slot_gedung?: number;
  is_admin?: boolean;
  daftar_gedung?: Array<{ id: number; nama_gedung: string; jenis_penghuni?: string | null }>;
  daftar_kamar: KamarItem[];
}

interface MahasiswaItem {
  id: number;
  nim: string;
  nama: string;
  nama_panggilan?: string;
  email: string;
  asal: string;
  jekel: string;
  kamar_id: number;
  nomor_kamar: string;
  lantai: number;
  nama_gedung: string;
  created_at: string | null;
}

function RoomPicker({
  daftarKamar,
  selectedKamarId,
  onSelectKamar,
  currentKamarId,
  allowAuto = false,
}: {
  daftarKamar: KamarItem[];
  selectedKamarId: string;
  onSelectKamar: (kamarId: string, nomorKamar: string, lantai: number) => void;
  currentKamarId?: number;
  allowAuto?: boolean;
}) {
  const [activeFloor, setActiveFloor] = useState<number>(1);
  const [searchRoom, setSearchRoom] = useState<string>("");

  useEffect(() => {
    if (selectedKamarId) {
      const found = daftarKamar.find((k) => String(k.id) === selectedKamarId);
      if (found) {
        setActiveFloor(found.lantai);
      }
    }
  }, [selectedKamarId, daftarKamar]);

  const floors = [1, 2, 3];

  const filteredRooms = daftarKamar.filter((k) => {
    if (searchRoom.trim()) {
      return k.nomor_kamar.toLowerCase().includes(searchRoom.trim().toLowerCase());
    }
    return k.lantai === activeFloor;
  });

  const selectedRoomObj = daftarKamar.find((k) => String(k.id) === selectedKamarId);

  return (
    <div className="flex flex-col gap-2.5 p-3.5 bg-[#f7f7f7] border border-[#cccccc] rounded-xl">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <label className="text-xs font-bold text-[#000000] flex items-center gap-1.5">
          <span>Pindah Kamar (Maksimal 4 Mahasiswa per Kamar)</span>
        </label>
        {selectedRoomObj && (
          <span className="text-[11px] font-semibold text-[#76b900] bg-[#f4f9eb] border border-[#b8e667] px-2.5 py-0.5 rounded-full">
            Kamar {selectedRoomObj.nomor_kamar} (Lt. {selectedRoomObj.lantai}) • {selectedRoomObj.total_penghuni}/4 Terisi
          </span>
        )}
      </div>

      {allowAuto && (
        <button
          type="button"
          onClick={() => onSelectKamar("", "", 1)}
          className={`w-full py-2 px-3 text-xs font-semibold rounded-lg border text-left transition-all flex items-center justify-between cursor-pointer ${
            selectedKamarId === ""
              ? "bg-[#f4f9eb] border-[#76b900] text-[#76b900] ring-1 ring-[#76b900]"
              : "bg-white border-[#cccccc] text-[#1a1a1a] hover:border-[#76b900]"
          }`}
        >
          <span className="flex items-center gap-2">
            <span>🎲</span>
            <span>Atur Otomatis / Acak oleh Sistem (Disarankan)</span>
          </span>
          {selectedKamarId === "" && (
            <span className="text-[11px] font-bold text-[#76b900]">Aktif ✓</span>
          )}
        </button>
      )}

      {/* Floor navigation tabs & Search */}
      <div className="flex flex-col sm:flex-row gap-2 items-center justify-between pt-1">
        <div className="flex gap-1.5 w-full sm:w-auto">
          {floors.map((fl) => {
            const countFloor = daftarKamar.filter((k) => k.lantai === fl);
            const availableFloor = countFloor.filter((k) => k.total_penghuni < 4 || k.id === currentKamarId).length;
            const isActive = activeFloor === fl && !searchRoom.trim();
            return (
              <button
                key={fl}
                type="button"
                onClick={() => {
                  setSearchRoom("");
                  setActiveFloor(fl);
                }}
                className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#76b900] text-black hover:bg-[#5a8d00] active:bg-[#3f8500] shadow-xs"
                    : "bg-white border border-[#cccccc] text-[#1a1a1a] hover:bg-[#f7f7f7]"
                }`}
              >
                Lantai {fl} ({availableFloor}/16)
              </button>
            );
          })}
        </div>
        <div className="w-full sm:w-44">
          <input
            type="text"
            placeholder="Cari no. kamar..."
            value={searchRoom}
            onChange={(e) => setSearchRoom(e.target.value)}
            className="w-full h-8 px-2.5 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs text-[#000000] outline-none"
          />
        </div>
      </div>

      {/* Rooms Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto p-1">
        {filteredRooms.map((k) => {
          const isCurrent = currentKamarId === k.id;
          const isFull = k.total_penghuni >= 4 && !isCurrent;
          const isSelected = selectedKamarId === String(k.id);

          return (
            <button
              key={k.id}
              type="button"
              disabled={isFull}
              onClick={() => onSelectKamar(String(k.id), k.nomor_kamar, k.lantai)}
              title={isFull ? `Kamar ${k.nomor_kamar} sudah penuh (maksimal 4 orang)` : `Kamar ${k.nomor_kamar}`}
              className={`relative p-2.5 rounded-lg border text-left transition-all flex flex-col justify-between ${
                isFull
                  ? "bg-[#f7f7f7] border-[#cccccc] text-[#757575] cursor-not-allowed opacity-60"
                  : isSelected
                  ? "bg-[#f4f9eb] border-[#76b900] text-[#76b900] ring-2 ring-[#76b900] shadow-xs cursor-pointer"
                  : "bg-white border-[#cccccc] text-[#000000] hover:border-[#76b900] hover:bg-[#f4f9eb] cursor-pointer"
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className={`text-xs font-bold font-mono ${isFull ? "line-through text-[#757575]" : ""}`}>
                  Kamar {k.nomor_kamar}
                </span>
                {isCurrent ? (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 bg-[#f4f9eb] text-[#000000] border border-[#b8e667] rounded">
                    Saat Ini
                  </span>
                ) : isFull ? (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 bg-[#fff1f2] text-[#e52020] border border-[#fecaca] rounded">
                    PENUH
                  </span>
                ) : (
                  <span className="text-[9px] font-medium text-[#000000]">
                    {4 - k.total_penghuni} slot
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between mt-2 pt-1 border-t border-[#cccccc] text-[10px]">
                <span className="text-[#5e5e5e]">Lt. {k.lantai}</span>
                <span className={`font-semibold ${isFull ? "text-[#e52020]" : "text-[#1a1a1a]"}`}>
                  {k.total_penghuni}/4 org
                </span>
              </div>
            </button>
          );
        })}
      </div>
      {filteredRooms.length === 0 && (
        <div className="text-center py-6 text-xs text-[#5e5e5e]">
          Tidak ada kamar yang sesuai pencarian.
        </div>
      )}
    </div>
  );
}

export default function FasilitatorMahasiswaPage() {
  const [gedung, setGedung] = useState<GedungData | null>(null);
  const [selectedGedungId, setSelectedGedungId] = useState<string>("");
  const [mahasiswaList, setMahasiswaList] = useState<MahasiswaItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [filterKamar, setFilterKamar] = useState<string>("all");
  const [sortOption, setSortOption] = useState<"default" | "mhs-asc" | "mhs-desc" | "kamar-asc" | "kamar-desc">("default");
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Sorting list mahasiswa
  const sortedMahasiswaList = useMemo(() => {
    if (!mahasiswaList || mahasiswaList.length === 0) return [];
    const list = [...mahasiswaList];

    if (sortOption === "mhs-asc") {
      return list.sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
    }
    if (sortOption === "mhs-desc") {
      return list.sort((a, b) => b.nama.localeCompare(a.nama, "id", { sensitivity: "base" }));
    }
    if (sortOption === "kamar-asc") {
      return list.sort((a, b) => {
        const kA = a.nomor_kamar || "";
        const kB = b.nomor_kamar || "";
        if (!kA && !kB) return 0;
        if (!kA) return 1;
        if (!kB) return -1;
        return kA.localeCompare(kB, "id", { numeric: true, sensitivity: "base" });
      });
    }
    if (sortOption === "kamar-desc") {
      return list.sort((a, b) => {
        const kA = a.nomor_kamar || "";
        const kB = b.nomor_kamar || "";
        if (!kA && !kB) return 0;
        if (!kA) return 1;
        if (!kB) return -1;
        return kB.localeCompare(kA, "id", { numeric: true, sensitivity: "base" });
      });
    }

    return list;
  }, [mahasiswaList, sortOption]);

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

  // Debounce search input (400ms) agar tidak memicu HTTP request pada setiap ketikan huruf
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Modals
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [selectedStudent, setSelectedStudent] = useState<MahasiswaItem | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    nim: "",
    nama: "",
    nama_panggilan: "",
    email: "",
    kamar_id: "",
    nomor_kamar: "",
    lantai: 1,
    asal: "",
    jekel: "L",
    password: "",
  });
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Import State
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<{
    total_baris_diproses: number;
    berhasil_dibuat: number;
    berhasil_diperbarui: number;
    gagal_count: number;
    errors: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchGedungDanMahasiswa = useCallback(async () => {
    try {
      setLoading(true);
      const gedungQuery = selectedGedungId ? `?gedung_id=${selectedGedungId}` : "";
      // 1. Ambil info gedung binaan fasilitator (atau global / filter gedung untuk admin)
      const resGedung = await api.get<{ success: boolean; data: GedungData }>(
        `/api/fasil/gedung-saya${gedungQuery}`
      );
      if (resGedung?.data) {
        setGedung(resGedung.data);
      }

      // 2. Ambil data mahasiswa binaan (menggunakan debounced search)
      const params = new URLSearchParams();
      if (debouncedSearch) params.append("search", debouncedSearch);
      if (filterKamar && filterKamar !== "all") params.append("kamar", filterKamar);
      if (selectedGedungId) params.append("gedung_id", selectedGedungId);

      const queryStr = params.toString() ? `?${params.toString()}` : "";
      const resMhs = await api.get<{
        success: boolean;
        data: { gedung_id: number | null; nama_gedung: string; total: number; mahasiswa: MahasiswaItem[] };
      }>(`/api/fasil/mahasiswa${queryStr}`);

      if (resMhs?.data?.mahasiswa) {
        setMahasiswaList(resMhs.data.mahasiswa);
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Gagal memuat data mahasiswa.";
      showToast("error", errorMsg);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filterKamar, selectedGedungId]);

  useEffect(() => {
    fetchGedungDanMahasiswa();
  }, [fetchGedungDanMahasiswa]);

  // Handle Add Student
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nim || !formData.nama) {
      showToast("error", "NIM dan Nama Mahasiswa wajib diisi.");
      return;
    }

    try {
      setSubmitting(true);
      const payload: Record<string, unknown> = {
        nim: formData.nim.trim(),
        nama: formData.nama.trim(),
        nama_panggilan: formData.nama_panggilan.trim() || undefined,
        email: formData.email.trim() || undefined,
        asal: formData.asal.trim() || undefined,
        jekel: gedung?.jenis_penghuni || formData.jekel || "L",
        // Password awal otomatis menggunakan NIM jika dikosongkan
        password: formData.password.trim() || formData.nim.trim(),
      };

      if (gedung?.is_admin && selectedGedungId) {
        payload.gedung_id = Number(selectedGedungId);
      }
      if (formData.kamar_id) {
        payload.kamar_id = Number(formData.kamar_id);
      } else if (formData.nomor_kamar) {
        payload.nomor_kamar = formData.nomor_kamar.trim();
        payload.lantai = Number(formData.lantai) || 1;
      }
      // Jika kamar_id & nomor_kamar kosong, backend akan mengalokasikan kamar otomatis/acak

      await api.post("/api/fasil/mahasiswa", payload);
      showToast("success", `Mahasiswa ${formData.nama} berhasil ditambahkan ke ${gedung?.nama_gedung}.`);
      setShowAddModal(false);
      resetForm();
      fetchGedungDanMahasiswa();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal menambahkan mahasiswa.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Edit Student
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    try {
      setSubmitting(true);
      const payload: Record<string, unknown> = {
        nama: formData.nama.trim(),
        nama_panggilan: formData.nama_panggilan.trim() || undefined,
        email: formData.email.trim() || undefined,
        asal: formData.asal.trim() || undefined,
        jekel: formData.jekel || undefined,
      };

      if (formData.kamar_id) {
        payload.kamar_id = Number(formData.kamar_id);
      } else if (formData.nomor_kamar) {
        payload.nomor_kamar = formData.nomor_kamar.trim();
      }

      await api.put(`/api/fasil/mahasiswa/${selectedStudent.id}`, payload);
      showToast("success", `Data mahasiswa ${formData.nama} berhasil diperbarui.`);
      setShowEditModal(false);
      setSelectedStudent(null);
      resetForm();
      fetchGedungDanMahasiswa();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal memperbarui mahasiswa.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Delete Student
  const handleDeleteConfirm = async () => {
    if (!selectedStudent) return;

    try {
      setSubmitting(true);
      await api.delete(`/api/fasil/mahasiswa/${selectedStudent.id}`);
      showToast("success", `Mahasiswa ${selectedStudent.nama} berhasil dihapus.`);
      setShowDeleteModal(false);
      setSelectedStudent(null);
      fetchGedungDanMahasiswa();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal menghapus mahasiswa.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle CSV Import
  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) {
      showToast("error", "Pilih berkas CSV terlebih dahulu.");
      return;
    }

    try {
      setSubmitting(true);
      const formDataUpload = new FormData();
      formDataUpload.append("file", csvFile);
      if (gedung?.is_admin && selectedGedungId) {
        formDataUpload.append("gedung_id", selectedGedungId);
      }

      const res = await api.post<{
        success: boolean;
        message: string;
        data: {
          total_baris_diproses: number;
          berhasil_dibuat: number;
          berhasil_diperbarui: number;
          gagal_count: number;
          errors: string[];
        };
      }>("/api/fasil/mahasiswa/import-csv", formDataUpload);

      if (res?.data) {
        setImportResult(res.data);
        showToast("success", `Import selesai: ${res.data.berhasil_dibuat} dibuat, ${res.data.berhasil_diperbarui} diperbarui.`);
        fetchGedungDanMahasiswa();
      }
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal mengimpor berkas CSV.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const qs = gedung?.id ? `?gedung_id=${gedung.id}` : "";
      const blob = await api.getBlob(`/api/fasil/mahasiswa/template-csv${qs}`);
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `template_import_mahasiswa_${gedung?.nama_gedung ? gedung.nama_gedung.replace(/\s+/g, "_").toLowerCase() : "asrama"}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal mengunduh template CSV.");
    }
  };

  const resetForm = () => {
    setFormData({
      nim: "",
      nama: "",
      nama_panggilan: "",
      email: "",
      kamar_id: "",
      nomor_kamar: "",
      lantai: 1,
      asal: "",
      jekel: gedung?.jenis_penghuni || "L",
      password: "",
    });
  };

  const openEditModal = (mhs: MahasiswaItem) => {
    setSelectedStudent(mhs);
    setFormData({
      nim: mhs.nim,
      nama: mhs.nama,
      nama_panggilan: mhs.nama_panggilan && mhs.nama_panggilan !== "-" ? mhs.nama_panggilan : "",
      email: mhs.email === "-" ? "" : mhs.email,
      kamar_id: mhs.kamar_id ? String(mhs.kamar_id) : "",
      nomor_kamar: mhs.nomor_kamar,
      lantai: mhs.lantai,
      asal: mhs.asal === "-" ? "" : mhs.asal,
      jekel: mhs.jekel === "-" ? (gedung?.jenis_penghuni || "L") : mhs.jekel,
      password: "",
    });
    setShowEditModal(true);
  };

  const openDeleteModal = (mhs: MahasiswaItem) => {
    setSelectedStudent(mhs);
    setShowDeleteModal(true);
  };

  return (
    <div className="flex flex-col gap-6 pb-16 w-full">
      {/* Toast Notification */}
      {notification && (
        <div
          role="status"
          className={`fixed top-4 right-4 z-50 px-4 py-3 border text-xs sm:text-sm font-semibold rounded-lg shadow-sm transition-all ${
            notification.type === "success"
              ? "bg-[#f4f9eb] text-[#000000] border-[#b8e667]"
              : "bg-[#fff1f2] text-[#e52020] border-[#fecaca]"
          }`}
        >
          {notification.message}
        </div>
      )}

      {/* Header: Title, Building & Count */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#cccccc]">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="ui-page-title">
              Data Master Mahasiswa
            </h1>
            {gedung?.jenis_penghuni && (
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#f4f9eb] text-[#000000] border border-[#b8e667]">
                {gedung.jenis_penghuni === "L" ? "Asrama Putra (Laki-laki)" : "Asrama Putri (Perempuan)"}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-2 text-sm text-[#5e5e5e] flex-wrap">
            <span className="font-semibold text-[#000000]">
              {gedung?.nama_gedung || "Gedung Binaan"}
            </span>
            <span>•</span>
            <span className="text-[#76b900] font-medium">
              {loading
                ? "Memuat..."
                : `${mahasiswaList.length} / ${gedung?.kapasitas_maksimal_gedung ?? 192} Mahasiswa Terdaftar`}
            </span>
            <span>•</span>
            <span className="text-[#5e5e5e] text-xs">
              {gedung?.total_kamar ?? 48} Kamar (Maks. 4 Org/Kamar)
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {gedung?.is_admin && gedung.daftar_gedung && gedung.daftar_gedung.length > 0 && (
            <select
              aria-label="Filter gedung mahasiswa"
              value={selectedGedungId}
              onChange={(e) => {
                setSelectedGedungId(e.target.value);
                setFilterKamar("all");
              }}
              className="h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs sm:text-sm font-semibold text-[#000000] outline-none cursor-pointer"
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
            onClick={handleDownloadTemplate}
            className="ui-btn-secondary text-xs sm:text-sm"
            title="Unduh format template CSV (NIM, Nama Panjang, Nama Panggilan, Jenis Kelamin, Email, Asal Daerah)"
          >
            Download Template CSV
          </button>

          <button
            type="button"
            onClick={() => {
              if (gedung?.is_admin && !selectedGedungId) {
                showToast("error", "Pilih gedung tujuan pada dropdown terlebih dahulu sebelum mengimpor CSV.");
                return;
              }
              setImportResult(null);
              setCsvFile(null);
              setShowImportModal(true);
            }}
            className="ui-btn-secondary text-xs sm:text-sm"
          >
            Import CSV
          </button>

          <button
            type="button"
            onClick={() => {
              if (gedung?.is_admin && !selectedGedungId) {
                showToast("error", "Pilih gedung tujuan pada dropdown terlebih dahulu sebelum menambah mahasiswa.");
                return;
              }
              resetForm();
              setShowAddModal(true);
            }}
            className="ui-btn-primary text-xs sm:text-sm"
          >
            Tambah Mahasiswa
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2">
        <div className="flex-1 max-w-md">
          <input
            type="text"
            placeholder="Cari mahasiswa (nama, panggilan, NIM, asal)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 px-3.5 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm text-[#000000] placeholder:text-[#5e5e5e] outline-none transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Filter Kamar */}
          <div className="flex items-center gap-2">
            <label htmlFor="filter-kamar-select" className="text-xs font-semibold text-[#5e5e5e] whitespace-nowrap">Filter Kamar:</label>
            <select
              id="filter-kamar-select"
              value={filterKamar}
              onChange={(e) => setFilterKamar(e.target.value)}
              className="h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs sm:text-sm font-medium text-[#000000] outline-none cursor-pointer transition-colors"
            >
              <option value="all">Semua Kamar (48 Kamar)</option>
              {gedung?.daftar_kamar.map((k) => (
                <option key={k.id} value={k.nomor_kamar}>
                  Kamar {k.nomor_kamar} (Lantai {k.lantai}) - {k.total_penghuni}/4 org
                </option>
              ))}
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
              className="h-10 px-3 bg-white border border-[#cccccc] focus:border-[#76b900] rounded-lg text-xs sm:text-sm font-medium text-[#000000] outline-none cursor-pointer transition-colors"
            >
              <option value="default">Default</option>
              <option value="mhs-asc">Mahasiswa (A — Z)</option>
              <option value="mhs-desc">Mahasiswa (Z — A)</option>
              <option value="kamar-asc">Kamar (0 — 3)</option>
              <option value="kamar-desc">Kamar (3 — 0)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Student List Table */}
      <div className="bg-white border border-[#cccccc] rounded-lg overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-sm text-[#5e5e5e]">
            Memuat data mahasiswa {gedung?.nama_gedung || ""}...
          </div>
        ) : mahasiswaList.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#5e5e5e]">
            Belum ada mahasiswa yang terdaftar pada {gedung?.nama_gedung || "gedung ini"}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f7f7f7] text-[#000000] border-b border-[#cccccc] font-semibold text-xs uppercase tracking-wider">
                <tr>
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
                      <span>NIM & Mahasiswa</span>
                      {sortOption === "mhs-asc" ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#f4f9eb] text-[#000000] border border-[#b8e667] rounded-md text-[10px] font-bold normal-case">
                          A-Z ↑
                        </span>
                      ) : sortOption === "mhs-desc" ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#f4f9eb] text-[#000000] border border-[#b8e667] rounded-md text-[10px] font-bold normal-case">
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
                      <span>Kamar & Lantai</span>
                      {sortOption === "kamar-asc" ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#f4f9eb] text-[#000000] border border-[#b8e667] rounded-md text-[10px] font-bold normal-case">
                          1-3 ↑
                        </span>
                      ) : sortOption === "kamar-desc" ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#f4f9eb] text-[#000000] border border-[#b8e667] rounded-md text-[10px] font-bold normal-case">
                          3-1 ↓
                        </span>
                      ) : (
                        <svg className="w-3.5 h-3.5 text-[#757575] opacity-40 group-hover:opacity-100 transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M7 15l5 5 5-5M7 9l5-5 5 5" />
                        </svg>
                      )}
                    </div>
                  </th>
                  <th className="px-5 py-3.5">Asal Daerah</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#cccccc]">
                {sortedMahasiswaList.map((mhs) => (
                  <tr key={mhs.id} className="hover:bg-[#f7f7f7] transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-[#000000]">{mhs.nama}</span>
                        {mhs.nama_panggilan && mhs.nama_panggilan !== "-" && (
                          <span className="text-[11px] font-medium px-2 py-0.5 bg-[#f4f9eb] text-[#000000] rounded border border-[#b8e667]">
                            &quot;{mhs.nama_panggilan}&quot;
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            mhs.jekel === "P"
                              ? "bg-[#f7f7f7] text-[#1a1a1a] border border-[#cccccc]"
                              : "bg-[#f7f7f7] text-[#1a1a1a] border border-[#cccccc]"
                          }`}
                        >
                          {mhs.jekel === "P" ? "Perempuan" : "Laki-laki"}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-[#5e5e5e] block mt-0.5">{mhs.nim}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-medium text-[#000000]">Kamar {mhs.nomor_kamar}</span>
                      <span className="block text-xs text-[#5e5e5e]">Lantai {mhs.lantai}</span>
                    </td>
                    <td className="px-5 py-4 text-[#1a1a1a]">{mhs.asal || "-"}</td>
                    <td className="px-5 py-4 font-mono text-xs text-[#5e5e5e]">{mhs.email || "-"}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(mhs)}
                          className="px-3 py-1.5 text-xs font-medium border border-[#cccccc] hover:border-[#000000] text-[#000000] bg-white rounded-md transition-colors cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteModal(mhs)}
                          className="px-3 py-1.5 text-xs font-medium border border-[#fecaca] hover:bg-[#fff1f2] text-[#e52020] bg-white rounded-md transition-colors cursor-pointer"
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

      {/* Modal: Tambah Mahasiswa */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 border border-[#cccccc] shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#cccccc] pb-3.5 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#000000]">
                  Tambah Mahasiswa Penghuni
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-semibold text-[#76b900] bg-[#f4f9eb] border border-[#b8e667] px-2 py-0.5 rounded-full inline-block">
                    Lokasi: {gedung?.nama_gedung}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#f4f9eb] text-[#000000] border border-[#b8e667]">
                    {gedung?.jenis_penghuni === "L" ? "Khusus Mahasiswa Putra (L)" : "Khusus Mahasiswi Putri (P)"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-[#5e5e5e] hover:text-[#000000] text-base p-1 cursor-pointer"
                aria-label="Tutup"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    NIM <span className="text-[#e52020]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nim}
                    onChange={(e) => setFormData({ ...formData, nim: e.target.value })}
                    placeholder="221152xxxx"
                    className="w-full h-10 px-3 border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm text-[#000000] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Nama Panjang <span className="text-[#e52020]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nama}
                    onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                    placeholder="Nama Lengkap"
                    className="w-full h-10 px-3 border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm text-[#000000] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Nama Panggilan
                  </label>
                  <input
                    type="text"
                    value={formData.nama_panggilan}
                    onChange={(e) => setFormData({ ...formData, nama_panggilan: e.target.value })}
                    placeholder="Nama Panggilan"
                    className="w-full h-10 px-3 border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm text-[#000000] outline-none"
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
                    placeholder="Kota / Daerah Asal"
                    className="w-full h-10 px-3 border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm text-[#000000] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Email Mahasiswa
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="mhs@unand.ac.id"
                    className="w-full h-10 px-3 border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm text-[#000000] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Password Awal
                  </label>
                  <input
                    type="text"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder={`Otomatis NIM (${formData.nim || '221152xxxx'})`}
                    className="w-full h-10 px-3 border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm font-mono text-[#000000] outline-none"
                  />
                  <span className="text-[11px] text-[#5e5e5e] mt-1 block">
                    Default otomatis NIM agar mahasiswa bisa login dan ganti sendiri.
                  </span>
                </div>
              </div>

              {/* Interactive Room Picker */}
              <div>
                <RoomPicker
                  daftarKamar={gedung?.daftar_kamar || []}
                  selectedKamarId={formData.kamar_id}
                  allowAuto={true}
                  onSelectKamar={(kId, nKamar, lt) => {
                    setFormData({
                      ...formData,
                      kamar_id: kId,
                      nomor_kamar: nKamar,
                      lantai: lt,
                    });
                  }}
                />
              </div>

              <div className="flex justify-end gap-2 mt-4 pt-3.5 border-t border-[#cccccc]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="ui-btn-secondary text-xs sm:text-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="ui-btn-primary text-xs sm:text-sm disabled:opacity-50"
                >
                  {submitting ? "Menyimpan..." : "Simpan Mahasiswa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Mahasiswa */}
      {showEditModal && selectedStudent && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 border border-[#cccccc] shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#cccccc] pb-3.5 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#000000]">
                  Edit Data Mahasiswa
                </h3>
                <span className="text-xs text-[#5e5e5e]">
                  NIM: {selectedStudent.nim} • {gedung?.nama_gedung} • Kamar Saat Ini: {selectedStudent.nomor_kamar}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="text-[#5e5e5e] hover:text-[#000000] text-base p-1 cursor-pointer"
                aria-label="Tutup"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Nama Panjang
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nama}
                    onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                    className="w-full h-10 px-3 border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm text-[#000000] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Nama Panggilan
                  </label>
                  <input
                    type="text"
                    value={formData.nama_panggilan}
                    onChange={(e) => setFormData({ ...formData, nama_panggilan: e.target.value })}
                    placeholder="Nama Panggilan"
                    className="w-full h-10 px-3 border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm text-[#000000] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Asal Daerah
                  </label>
                  <input
                    type="text"
                    value={formData.asal}
                    onChange={(e) => setFormData({ ...formData, asal: e.target.value })}
                    className="w-full h-10 px-3 border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm text-[#000000] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#000000] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full h-10 px-3 border border-[#cccccc] focus:border-[#76b900] rounded-lg text-sm text-[#000000] outline-none"
                  />
                </div>
              </div>

              {/* Interactive Room Picker for Moving Rooms */}
              <div>
                <RoomPicker
                  daftarKamar={gedung?.daftar_kamar || []}
                  selectedKamarId={formData.kamar_id}
                  currentKamarId={selectedStudent.kamar_id}
                  allowAuto={false}
                  onSelectKamar={(kId, nKamar, lt) => {
                    setFormData({
                      ...formData,
                      kamar_id: kId,
                      nomor_kamar: nKamar,
                      lantai: lt,
                    });
                  }}
                />
                <span className="text-[11px] text-[#5e5e5e] mt-1.5 block">
                  Catatan: Kamar yang sudah terisi 4 orang (PENUH) dinonaktifkan otomatis dan tidak dapat dipilih.
                </span>
              </div>

              <div className="flex justify-end gap-2 mt-4 pt-3.5 border-t border-[#cccccc]">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="ui-btn-secondary text-xs sm:text-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="ui-btn-primary text-xs sm:text-sm disabled:opacity-50"
                >
                  {submitting ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Hapus Mahasiswa */}
      {showDeleteModal && selectedStudent && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 border border-[#fecaca] shadow-xl">
            <h3 className="text-base font-bold text-[#e52020] mb-2">
              Konfirmasi Hapus Mahasiswa
            </h3>
            <p className="text-sm text-[#1a1a1a] mb-4">
              Apakah Anda yakin ingin menghapus mahasiswa <span className="font-semibold text-[#000000]">{selectedStudent.nama}</span> ({selectedStudent.nim}) dari {gedung?.nama_gedung}? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="ui-btn-secondary text-xs sm:text-sm"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDeleteConfirm}
                className="ui-btn-danger text-xs sm:text-sm disabled:opacity-50"
              >
                {submitting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Import CSV */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 border border-[#cccccc] shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#cccccc] pb-3.5 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#000000]">
                  Import Mahasiswa Massal (CSV)
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-semibold text-[#76b900] bg-[#f4f9eb] border border-[#b8e667] px-2 py-0.5 rounded-full inline-block">
                    Target: {gedung?.nama_gedung}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#f4f9eb] text-[#000000] border border-[#b8e667]">
                    {gedung?.jenis_penghuni === "L" ? "Khusus Laki-laki (L)" : "Khusus Perempuan (P)"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="text-[#5e5e5e] hover:text-[#000000] text-base p-1 cursor-pointer"
                aria-label="Tutup"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="flex flex-col gap-4">
              {/* Petunjuk Format Template CSV */}
              <div className="p-3.5 bg-[#f4f9eb] border border-[#b8e667] rounded-lg text-xs space-y-2">
                <div className="font-semibold text-[#000000] flex items-center justify-between">
                  <span>Format Template CSV (Skenario B Asrama)</span>
                </div>
                <p className="text-[#000000] leading-relaxed">
                  Template CSV memuat <strong>6 kolom</strong> berikut:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 bg-white border border-[#b8e667] text-[#000000] rounded font-mono font-medium text-[11px]">NIM</span>
                  <span className="px-2 py-0.5 bg-white border border-[#b8e667] text-[#000000] rounded font-mono font-medium text-[11px]">Nama Panjang</span>
                  <span className="px-2 py-0.5 bg-white border border-[#b8e667] text-[#000000] rounded font-mono font-medium text-[11px]">Nama Panggilan</span>
                  <span className="px-2 py-0.5 bg-[#f4f9eb] border border-[#76b900] text-[#000000] rounded font-mono font-bold text-[11px]">Jenis Kelamin</span>
                  <span className="px-2 py-0.5 bg-white border border-[#b8e667] text-[#000000] rounded font-mono font-medium text-[11px]">Email</span>
                  <span className="px-2 py-0.5 bg-white border border-[#b8e667] text-[#000000] rounded font-mono font-medium text-[11px]">Asal Daerah</span>
                </div>
                <div className="text-[11px] text-[#000000] space-y-1 pt-1.5 border-t border-[#b8e667]">
                  <div>🔒 <strong>Validasi Gender Ketat:</strong> Mahasiswa perempuan <strong>dilarang masuk</strong> ke asrama putra (dan sebaliknya). Baris dengan jenis kelamin berbeda akan otomatis ditolak.</div>
                  <div>🏢 <strong>Kapasitas Kamar:</strong> Maksimal 4 orang per kamar (total 192 mahasiswa per gedung). Sistem akan mengalokasikan kamar yang masih memiliki slot kosong.</div>
                  <div>🔑 <strong>Password Awal:</strong> Otomatis menggunakan <strong>NIM</strong> masing-masing mahasiswa.</div>
                </div>
              </div>

              <div className="border border-dashed border-[#cccccc] p-6 text-center rounded-lg bg-[#f7f7f7]">
                <input
                  type="file"
                  accept=".csv"
                  ref={fileInputRef}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setCsvFile(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="ui-btn-secondary text-xs sm:text-sm mb-2"
                >
                  Pilih Berkas CSV
                </button>
                <p className="text-xs text-[#5e5e5e]">
                  {csvFile ? `File terpilih: ${csvFile.name}` : "Hanya mendukung file .csv dengan encoding UTF-8"}
                </p>
              </div>

              {importResult && (
                <div className="p-3.5 border border-[#cccccc] bg-[#f7f7f7] rounded-lg text-xs space-y-1">
                  <div className="font-semibold text-[#000000]">Hasil Pemrosesan:</div>
                  <div className="text-[#000000]">✓ {importResult.berhasil_dibuat} mahasiswa baru dibuat</div>
                  <div className="text-[#5e5e5e]">↻ {importResult.berhasil_diperbarui} data diperbarui</div>
                  {importResult.gagal_count > 0 && (
                    <div className="text-[#e52020] mt-1">
                      ✕ {importResult.gagal_count} baris gagal:
                      <ul className="list-disc list-inside text-xs text-[#5e5e5e] mt-1 max-h-24 overflow-y-auto">
                        {importResult.errors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between items-center pt-3.5 border-t border-[#cccccc]">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="text-xs font-semibold text-[#76b900] hover:underline"
                >
                  Unduh Format Template CSV
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImportModal(false)}
                    className="ui-btn-secondary text-xs sm:text-sm"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !csvFile}
                    className="ui-btn-primary text-xs sm:text-sm disabled:opacity-50"
                  >
                    {submitting ? "Mengimpor..." : "Mulai Import"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
