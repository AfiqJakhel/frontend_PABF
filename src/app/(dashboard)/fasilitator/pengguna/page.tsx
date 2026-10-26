"use client";

import { useRef, useState } from "react";
import { useMutation } from "@/hooks/useApi";
import type { ApiResponse } from "@/types/attendance";

interface ImportResult {
  created: number;
  rows: number;
}

export default function FasilitatorPenggunaPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const { mutate, loading, error } = useMutation<ApiResponse<ImportResult>>("POST", "/api/fasil/users/import");
  const [message, setMessage] = useState("");

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    if (!file) {
      setMessage("Pilih file CSV atau XLSX terlebih dahulu.");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await mutate(formData);
      setMessage(response.message);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch {
      // Error ditampilkan dari state useMutation.
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-12 w-full">
      <div>
        <h1 className="ui-page-title">Impor Pengguna Massal</h1>
        <p className="ui-meta mt-1">Tambahkan mahasiswa atau pengguna fasilitator melalui file data CSV atau Excel.</p>
      </div>

      <div className="bg-white rounded-xl border border-[#cccccc] p-6 md:p-8 max-w-2xl shadow-xs">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <div>
            <label htmlFor="user-import" className="block text-sm font-semibold text-[#000000] mb-2">
              File Data Pengguna (.csv, .xlsx)
            </label>
            <input
              ref={inputRef}
              id="user-import"
              type="file"
              accept=".csv,.xlsx"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="w-full text-sm p-3 border border-[#cccccc] rounded-lg bg-[#f7f7f7] file:mr-4 file:py-2 file:px-4 file:rounded-md file:border file:border-[#cccccc] file:text-xs file:font-semibold file:bg-white file:text-[#1a1a1a] hover:file:bg-[#e5e5e5] cursor-pointer"
            />
          </div>

          <div className="p-3.5 bg-[#f7f7f7] rounded-lg border border-[#cccccc] text-xs text-[#5e5e5e] leading-relaxed">
            <span className="font-semibold text-[#000000]">Format kolom:</span>
            <ul className="list-disc pl-5 mt-1 space-y-0.5">
              <li><span className="font-medium text-[#000000]">Kolom wajib:</span> <code className="bg-white border border-[#cccccc] px-1 py-0.5 rounded text-[#1a1a1a] font-mono">nim</code>, <code className="bg-white border border-[#cccccc] px-1 py-0.5 rounded text-[#1a1a1a] font-mono">nama</code>, <code className="bg-white border border-[#cccccc] px-1 py-0.5 rounded text-[#1a1a1a] font-mono">password</code></li>
              <li><span className="font-medium text-[#000000]">Kolom opsional:</span> <code className="bg-white border border-[#cccccc] px-1 py-0.5 rounded text-[#1a1a1a] font-mono">role</code>, <code className="bg-white border border-[#cccccc] px-1 py-0.5 rounded text-[#1a1a1a] font-mono">email</code>, <code className="bg-white border border-[#cccccc] px-1 py-0.5 rounded text-[#1a1a1a] font-mono">asal</code>, <code className="bg-white border border-[#cccccc] px-1 py-0.5 rounded text-[#1a1a1a] font-mono">jekel</code>, <code className="bg-white border border-[#cccccc] px-1 py-0.5 rounded text-[#1a1a1a] font-mono">kamar_id</code></li>
            </ul>
          </div>

          {message && (
            <div role="status" className="rounded-lg border border-[#b8e667] bg-[#f4f9eb] px-4 py-3 text-sm text-[#000000]">
              {message}
            </div>
          )}
          {error && (
            <div role="alert" className="rounded-lg border border-[#fecaca] bg-[#fff1f2] px-4 py-3 text-sm text-[#e52020]">
              Impor gagal: {error}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || !file}
              className="ui-btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Memproses Impor..." : "Mulai Impor Pengguna"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}