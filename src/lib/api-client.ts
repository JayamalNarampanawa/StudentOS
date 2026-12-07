export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    code = "API_ERROR",
    details?: Record<string, string>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function attemptTokenRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch("/api/auth/refresh", {
          method: "POST",
          credentials: "include",
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  input: string,
  init: RequestInit = {},
  retryOnAuth = true
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(input, {
    ...init,
    headers,
    credentials: "include",
  });

  if (
    res.status === 401 &&
    retryOnAuth &&
    !input.includes("/api/auth/login") &&
    !input.includes("/api/auth/refresh")
  ) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      return apiFetch<T>(input, init, false);
    }
  }

  const contentType = res.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await res.json() : null;

  if (!res.ok) {
    const errObj = payload?.error;
    throw new ApiClientError(
      res.status,
      errObj?.message ?? `Request failed (${res.status})`,
      errObj?.code ?? "HTTP_ERROR",
      errObj?.details
    );
  }

  return payload as T;
}
