import { api } from "@/lib/apiClient";
import type {
  AreaAbsensi,
  AreaAbsensiResponse,
  BuatAreaPayload,
  UpdateAreaPayload,
} from "@/types/areaAbsensi";
import type { ApiResponse } from "@/types/attendance";

// ─── Facilitator Building-Scoped Polygon API ─────────────────────────────────

export interface FasilPolygonListResponse {
  success: boolean;
  message: string;
  data: {
    gedung_id: number;
    nama_gedung: string;
    areas: AreaAbsensi[];
  };
}

export function getPolygonFasil(aktifOnly: boolean = false) {
  const query = aktifOnly ? "?aktif=true" : "";
  return api.get<FasilPolygonListResponse>(`/api/fasil/polygon${query}`);
}

export function buatPolygonFasil(payload: BuatAreaPayload) {
  return api.post<AreaAbsensiResponse>(
    "/api/fasil/polygon",
    payload as unknown as Record<string, unknown>
  );
}

export function updatePolygonFasil(areaId: number, payload: UpdateAreaPayload) {
  return api.put<AreaAbsensiResponse>(
    `/api/fasil/polygon/${areaId}`,
    payload as unknown as Record<string, unknown>
  );
}

export function hapusPolygonFasil(areaId: number) {
  return api.delete<ApiResponse<null>>(`/api/fasil/polygon/${areaId}`);
}

export function toggleActivePolygonFasil(areaId: number) {
  return api.patch<AreaAbsensiResponse>(`/api/fasil/polygon/${areaId}/toggle`);
}

export const areaAbsensiService = {
  getPolygonFasil,
  buatPolygonFasil,
  updatePolygonFasil,
  hapusPolygonFasil,
  toggleActivePolygonFasil,
};

export default areaAbsensiService;
