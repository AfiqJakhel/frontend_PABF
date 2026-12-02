"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/store/AuthProvider";
import { getSemuaArea } from "@/services/areaAbsensiService";
import type { AreaAbsensi } from "@/types/areaAbsensi";

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const [areas, setAreas] = useState<AreaAbsensi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await getSemuaArea();
        if (mounted) {
          setAreas(res.data ?? []);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Gagal memuat data area.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const activeCount = areas.filter((a) => a.is_active).length;

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white p-6 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Dashboard Administrator
            </h1>
            <p className="text-sm text-slate-600">
              Masuk sebagai <span className="font-medium">{user?.nama ?? "Admin"}</span> ({user?.role})
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/fasilitator/dashboard"
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Lihat Dashboard Fasilitator
            </Link>
            <button
              onClick={logout}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Keluar
            </button>
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Area Absensi</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">
              {loading ? "..." : areas.length}
            </p>
          </div>
          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Area Aktif</p>
            <p className="mt-1 text-3xl font-bold text-emerald-600">
              {loading ? "..." : activeCount}
            </p>
          </div>
          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Area Nonaktif</p>
            <p className="mt-1 text-3xl font-bold text-slate-600">
              {loading ? "..." : areas.length - activeCount}
            </p>
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">
            Daftar Area Absensi (Semua Gedung)
          </h2>
          {error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : loading ? (
            <p className="text-sm text-slate-500">Memuat data...</p>
          ) : areas.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada area absensi terdaftar.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2 pr-4">Nama Area</th>
                    <th className="py-2 pr-4">Deskripsi</th>
                    <th className="py-2 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {areas.map((area) => (
                    <tr key={area.id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">
                        {area.nama}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-600">
                        {area.deskripsi ?? "-"}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            area.is_active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {area.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
