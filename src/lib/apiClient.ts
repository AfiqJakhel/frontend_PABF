/**
 * apiClient — Fetch wrapper untuk semua request ke backend.
 *
 * Fitur:
 * - Auto-attach header `Authorization: Bearer <token>` dari localStorage
 * - Handle 401: hapus token lama dan redirect ke /login
 * - Melempar Error dengan message dari response JSON (field `message`)
 */

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" && window.location.port === "3000"
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : "");

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: Record<string, unknown> | FormData | null;
};

/**
 * Ambil token dari localStorage (hanya di browser).
 */
function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

/**
 * Hapus semua data auth dan redirect ke halaman login.
 */
function handleUnauthorized(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("access_token");
  localStorage.removeItem("user");
  window.location.href = "/login";
}

/**
 * Core fetch wrapper.
 *
 * @param endpoint - Path relatif, e.g. `/api/fasil/sesi`
 * @param options  - RequestInit standar + body boleh berupa plain object
 */
async function apiClient<T = unknown>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const token = getToken();

  const headers: HeadersInit = {
    ...(options.headers as Record<string, string>),
  };

  // Attach token kalau ada
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  // Serialisasi body: plain object → JSON, FormData → biarkan browser yang set Content-Type
  let body: BodyInit | null | undefined = undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body != null) {
    body = JSON.stringify(options.body);
    (headers as Record<string, string>)["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    body,
  });

  // 401 → session habis / token tidak valid, paksa login ulang.
  // Dikecualikan untuk endpoint login (401 di sana = kredensial salah) dan
  // request tanpa token (belum pernah login, jadi bukan "sesi berakhir").
  const isLoginRequest = endpoint.startsWith("/api/auth/login");
  if (response.status === 401 && !isLoginRequest && token) {
    handleUnauthorized();
    throw new Error("Sesi telah berakhir. Silakan login kembali.");
  }

  // Coba parse JSON; kalau response kosong (204, dll.) kembalikan null
  const contentType = response.headers.get("content-type") ?? "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const message =
      (data as { message?: string } | null)?.message ??
      `Request gagal dengan status ${response.status}`;
    throw new Error(message);
  }

  return data as T;
}

// ─── Shorthand helpers ────────────────────────────────────────────────────────

export const api = {
  get: <T = unknown>(endpoint: string, options?: Omit<RequestOptions, "body">) =>
    apiClient<T>(endpoint, { ...options, method: "GET" }),

  post: <T = unknown>(
    endpoint: string,
    body?: Record<string, unknown> | FormData,
    options?: Omit<RequestOptions, "body">
  ) => apiClient<T>(endpoint, { ...options, method: "POST", body }),

  put: <T = unknown>(
    endpoint: string,
    body?: Record<string, unknown> | FormData,
    options?: Omit<RequestOptions, "body">
  ) => apiClient<T>(endpoint, { ...options, method: "PUT", body }),

  patch: <T = unknown>(
    endpoint: string,
    body?: Record<string, unknown> | FormData,
    options?: Omit<RequestOptions, "body">
  ) => apiClient<T>(endpoint, { ...options, method: "PATCH", body }),

  delete: <T = unknown>(endpoint: string, options?: Omit<RequestOptions, "body">) =>
    apiClient<T>(endpoint, { ...options, method: "DELETE" }),

  getBlob: async (endpoint: string): Promise<Blob> => {
    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "GET",
      headers,
    });

    if (response.status === 401 && token) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
      throw new Error("Sesi telah berakhir. Silakan login kembali.");
    }

    if (!response.ok) {
      let errMsg = `Gagal mengunduh berkas (Status ${response.status})`;
      try {
        const errJson = await response.json();
        if (errJson?.message) errMsg = errJson.message;
      } catch {
        // Bukan json
      }
      throw new Error(errMsg);
    }

    return await response.blob();
  },
};

export default apiClient;
