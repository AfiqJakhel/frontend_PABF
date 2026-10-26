/**
 * Utility fungsi pemformatan tanggal Indonesia (lokalisasi id-ID)
 */
export function formatTanggalIndo(tglStr?: string | null): string {
  if (!tglStr) return "-";
  try {
    const d = new Date(tglStr);
    if (isNaN(d.getTime())) return tglStr;
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return tglStr;
  }
}
