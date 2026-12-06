"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";

interface NavbarProps {
  onToggleMobileMenu?: () => void;
}

export default function Navbar({ onToggleMobileMenu }: NavbarProps) {
  const pathname = usePathname();
  const [currentDateTime, setCurrentDateTime] = useState<string>("");

  const isAdminRoute = pathname.startsWith("/admin");
  const isFasilitator = pathname.startsWith("/fasilitator");

  // Determine page title based on pathname (role fasilitator tidak menampilkan judul di header agar tidak duplikat dengan judul halaman)
  let pageTitle = "";
  if (!isFasilitator) {
    pageTitle = "Dashboard Mahasiswa";
    if (pathname.includes("/admin/fasilitator")) pageTitle = "Manajemen Fasilitator";
    else if (pathname.includes("/admin/kegiatan")) pageTitle = "Manajemen Kegiatan Global";
    else if (isAdminRoute) pageTitle = "Portal Administrator";
    else if (pathname.includes("/mahasiswa/presensi")) pageTitle = "Ambil Presensi Foto";
    else if (pathname.includes("/mahasiswa/izin")) pageTitle = "Perizinan Mahasiswa";
    else if (pathname.includes("/mahasiswa/riwayat")) pageTitle = "Riwayat Presensi";
  }

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: "Asia/Jakarta",
      };

      const formatter = new Intl.DateTimeFormat("id-ID", options);
      const formatted = formatter.format(now);
      setCurrentDateTime(`${formatted} WIB`);
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="h-16 bg-white border-b border-[#cccccc] px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20">
      {/* Left: Mobile Toggle & Page Context */}
      <div className="flex items-center gap-3">
        {/* Mobile menu button */}
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2 rounded-lg text-[#1a1a1a] hover:bg-[#f7f7f7] transition-colors cursor-pointer"
          aria-label="Buka Menu"
        >
          <svg
            className="w-5 h-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {!isFasilitator && pageTitle && (
          <div className="flex items-center gap-2.5">
            <span className="text-base sm:text-lg font-bold text-[#000000] tracking-tight">
              {pageTitle}
            </span>
          </div>
        )}
      </div>

      {/* Right: Realtime Clock with Functional Icon */}
      <div className="flex items-center">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-mono font-medium text-[#5e5e5e]">
          <svg
            className="w-4 h-4 text-[#76b900] shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span className="tracking-tight">{currentDateTime || "Memuat waktu..."}</span>
        </div>
      </div>
    </header>
  );
}
