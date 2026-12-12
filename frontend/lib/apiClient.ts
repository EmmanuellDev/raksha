/** Typed fetch wrapper. Never caches (cache: "no-store"). Every failure becomes an ApiError with a code. */
import type { ApiErrorBody } from "@/types/api";
import { GENERAL_ERROR_CODE, messageFor } from "@/lib/errorMessages";

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    public readonly status: number,
    public readonly requestId: string | null,
  ) {
    super(messageFor(code));
    this.name = "ApiError";
  }
}

function isErrorBody(value: unknown): value is ApiErrorBody {
  const err = (value as ApiErrorBody | null)?.error;
  return typeof err === "object" && err !== null && typeof err.code === "string";
}

export function createApiClient(baseUrl: string, fetchImpl: typeof fetch = fetch) {
  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, { ...init, cache: "no-store" });
    } catch {
      throw new ApiError(GENERAL_ERROR_CODE, 0, null);
    }
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      if (isErrorBody(body)) throw new ApiError(body.error.code, response.status, body.error.request_id);
      throw new ApiError(GENERAL_ERROR_CODE, response.status, response.headers.get("X-Request-ID"));
    }
    return body as T;
  }

  return {
    get: <T>(path: string) => request<T>(path),
    post: <T>(path: string, payload: unknown) =>
      request<T>(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
  };
}
