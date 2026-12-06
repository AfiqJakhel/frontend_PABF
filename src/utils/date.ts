/**
 * Utility fungsi pemformatan tanggal Indonesia (lokalisasi id-ID).
 * Aman dari bug timezone off-by-1-day untuk string tanggal murni YYYY-MM-DD.
 */
export function formatTanggalIndo(tglStr?: string | null): string {
  if (!tglStr) return "-";
  try {
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tglStr.trim());
    const d = dateOnlyMatch
      ? new Date(Date.UTC(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]), 12, 0, 0))
      : new Date(tglStr);
    if (isNaN(d.getTime())) return tglStr;
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    });
  } catch {
    return tglStr;
  }
}
