import { ClientLogger } from "./Logger";

export interface PostJsonOptions<TBody = unknown> {
  /** Цільовий URL або відносний BFF-шлях (наприклад, `"/api/auth/register"`). */
  url: string;
  /** Тіло запиту, яке серіалізується в JSON. */
  body: TBody;
  /** Додаткові заголовки (за замовчуванням додається `Content-Type: application/json`). */
  headers?: Record<string, string>;
  /** Режим передачі credentials (за замовчуванням `"include"`). */
  credentials?: RequestCredentials;
  /** Зовнішній або локальний `AbortSignal` для скасування/таймауту. */
  signal?: AbortSignal;
  /** Таймаут у мілісекундах (якщо не передано власний `signal`). */
  timeoutMs?: number;
  /** Логер модуля (`loginLogger`, `registerLogger` тощо). */
  logger?: ClientLogger;
  /** Безпечні метадані для логів (наприклад, замаскований email, `username`). */
  logMeta?: Record<string, unknown>;
}

export interface PostJsonResult<TData> {
  ok: boolean;
  status: number;
  statusText: string;
  durationMs: number;
  data: TData | null;
  headers: Headers;
}

export class HttpRequestError extends Error {
  readonly code: "NETWORK" | "TIMEOUT" | "ABORTED";
  readonly durationMs: number;
  readonly cause?: unknown;

  constructor(
    code: "NETWORK" | "TIMEOUT" | "ABORTED",
    message: string,
    durationMs: number,
    cause?: unknown,
  ) {
    super(message);
    this.name = "HttpRequestError";
    this.code = code;
    this.durationMs = durationMs;
    this.cause = cause;
  }
}

export async function Post<TResponse = unknown, TBody = unknown>(
  options: PostJsonOptions<TBody>,
): Promise<PostJsonResult<TResponse>> {
  const {
    url,
    body,
    headers,
    credentials = "include",
    signal,
    timeoutMs = 15_000,
    logger,
    logMeta,
  } = options;

  const mergedHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...headers,
  };

  const reqContext = {
    method: "POST",
    url,
    credentials,
    headers: mergedHeaders,
    meta: logMeta,
  };

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  signal?.addEventListener("abort", onExternalAbort, { once: true });

  const startedAt = performance.now();
  logger?.httpRequest(reqContext);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: mergedHeaders,
      credentials,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const durationMs = Math.round(performance.now() - startedAt);
    const contentType = res.headers.get("content-type") ?? "";
    const data = contentType.includes("application/json")
      ? ((await res.json().catch(() => null)) as TResponse | null)
      : ((await res.text().catch(() => null)) as TResponse | null);

    logger?.httpResponse(reqContext, {
      status: res.status,
      statusText: res.statusText,
      ok: res.ok,
      durationMs,
      contentType: res.headers.get("content-type"),
      requestId: res.headers.get("x-request-id"),
      redirected: res.redirected,
      body: data,
    });

    return {
      ok: res.ok,
      status: res.status,
      statusText: res.statusText,
      durationMs,
      data,
      headers: res.headers,
    };
  } catch (err) {
    const durationMs = Math.round(performance.now() - startedAt);

    const code: HttpRequestError["code"] = timedOut
      ? "TIMEOUT"
      : signal?.aborted
        ? "ABORTED"
        : "NETWORK";

    const wrappedError = new HttpRequestError(
      code,
      code === "TIMEOUT"
        ? `POST ${url} timed out after ${timeoutMs}ms`
        : code === "ABORTED"
          ? `POST ${url} was aborted`
          : `Network error during POST ${url}`,
      durationMs,
      err,
    );

    logger?.httpError(reqContext, wrappedError, durationMs);
    throw wrappedError;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onExternalAbort);
  }
}