"use client";

import React, { useEffect, useState } from "react";

interface RejectReasonDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (catatan: string) => void;
  isLoading?: boolean;
}

export default function RejectReasonDialog({
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
}: RejectReasonDialogProps) {
  const [catatan, setCatatan] = useState("");
  const [error, setError] = useState("");

  const handleClose = () => {
    setCatatan("");
    setError("");
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) {
        setCatatan("");
        setError("");
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = catatan.trim();
    if (!cleaned) {
      setError("Alasan penolakan wajib diisi.");
      return;
    }
    if (cleaned.length < 3) {
      setError("Alasan penolakan minimal 3 karakter.");
      return;
    }
    setError("");
    onSubmit(cleaned);
    setCatatan("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reject-reason-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) handleClose();
      }}
    >
      <div className="w-full max-w-md bg-white border border-[#cccccc] rounded-xl p-6 shadow-lg">
        <h3 id="reject-reason-title" className="text-base font-bold text-[#000000]">
          Tolak Pengajuan Izin
        </h3>
        <p className="text-xs text-[#757575] mt-1 leading-relaxed">
          Berikan catatan atau alasan penolakan agar mahasiswa mengetahui penyebab pengajuan ditolak.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#1a1a1a] mb-1">
              Catatan Penolakan <span className="text-[#e52020]">*</span>
            </label>
            <textarea
              rows={3}
              className="izin-textarea rounded-lg"
              placeholder="Contoh: Bukti surat dokter tidak jelas atau tanggal izin tidak sesuai..."
              value={catatan}
              onChange={(e) => {
                setCatatan(e.target.value);
                if (error) setError("");
              }}
              disabled={isLoading}
            />
            {error && <p className="text-xs text-[#e52020] mt-1">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2 mt-2">
            <button
              type="button"
              className="izin-btn-outline rounded-lg"
              onClick={handleClose}
              disabled={isLoading}
            >
              Batal
            </button>
            <button
              type="submit"
              className="izin-btn-danger-outline font-semibold rounded-lg"
              disabled={isLoading}
            >
              {isLoading ? "Memproses..." : "Konfirmasi Tolak"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
