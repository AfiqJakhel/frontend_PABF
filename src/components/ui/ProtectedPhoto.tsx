"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";

interface ProtectedPhotoProps {
  fotoWajah: string | null | undefined;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
}

/**
 * Memuat foto presensi melalui endpoint `/uploads/...` dengan header Authorization Bearer JWT
 * menggunakan `api.getBlob`, sehingga foto sensitif tidak pernah disajikan secara publik.
 */
export default function ProtectedPhoto({
  fotoWajah,
  alt,
  className = "w-full h-full object-cover",
  fallback = null,
}: ProtectedPhotoProps) {
  const [state, setState] = useState<{
    src: string | null;
    blobUrl: string | null;
    failed: boolean;
  }>({ src: null, blobUrl: null, failed: false });

  useEffect(() => {
    if (!fotoWajah) {
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;
    const normalized = fotoWajah.startsWith("/uploads/")
      ? fotoWajah
      : `/uploads/${fotoWajah.replace(/^\/+/, "")}`;

    api
      .getBlob(normalized)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setState({ src: fotoWajah, blobUrl: objectUrl, failed: false });
      })
      .catch(() => {
        if (!cancelled) {
          setState({ src: fotoWajah, blobUrl: null, failed: true });
        }
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [fotoWajah]);

  const isCurrent = state.src === fotoWajah;
  const blobUrl = isCurrent ? state.blobUrl : null;
  const failed = isCurrent ? state.failed : false;

  if (!fotoWajah || failed) {
    return <>{fallback}</>;
  }

  if (!blobUrl) {
    return (
      <div className={`${className} animate-pulse bg-[#e5e7eb]`} aria-label="Memuat foto..." />
    );
  }

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={blobUrl} alt={alt} className={className} />;
}
