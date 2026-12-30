/**
 * Severity levels supported by {@link ClientLogger}.
 *
 * - `debug` — low-level diagnostics for local development.
 * - `info` — normal events and successful operations.
 * - `warn` — expected anomalies or rejected server responses (e.g., `4xx`).
 * - `error` — critical failures, thrown exceptions, and network errors.
 */
export type LogLevel = "debug" | "info" | "warn" | "error";

/**
 * Error record passed to the external {@link ClientLoggerOptions.onError} callback.
 */
export interface ErrorLogEntry {
  /** Logger namespace/scope where the error occurred. */
  scope: string;
  /** Short description of the event or error. */
  message: string;
  /** Sanitized payload (with sensitive keys redacted). */
  payload: Record<string, unknown>;
}

/**
 * Configuration options for a {@link ClientLogger} instance.
 */
export interface ClientLoggerOptions {
  /** Module or logging context name (for example, `"auth"` or `"auth:register"`). */
  scope: string;
  /**
   * Explicitly enables or disables browser console output.
   * When omitted, falls back to `isDebugEnabledByEnv()`.
   *
   * @remarks Even when `enabled` is `false`, `error`-level events still invoke {@link onError}.
   */
  enabled?: boolean;
  /**
   * Additional key names (case-insensitive) whose values should be replaced with `"[REDACTED]"`.
   */
  redactKeys?: string[];
  /**
   * External hook for capturing errors (for example, forwarding to Sentry or a custom endpoint).
   */
  onError?: (entry: ErrorLogEntry) => void;
}

/**
 * Outgoing HTTP request metadata for unified logging.
 */
export interface HttpLogContext {
  /** HTTP method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, etc.). */
  method: string;
  /** Target URL or relative path (for example, `"/api/auth/register"`). */
  url: string;
  /** Fetch API credentials mode (`"include"`, `"same-origin"`, `"omit"`). */
  credentials?: RequestCredentials;
  /** Request headers (sensitive headers such as `Authorization` or `Cookie` are redacted). */
  headers?: Record<string, string>;
  /** Additional safe metadata (for example, masked email, `username`, `requestId`). */
  meta?: Record<string, unknown>;
}

/**
 * HTTP response metadata and body for {@link ClientLogger.httpResponse}.
 */
export interface HttpResponseLogContext {
  /** HTTP status code (for example, `200`, `201`, `400`, `401`, `500`). */
  status: number;
  /** Status text from the response (`res.statusText`). */
  statusText: string;
  /** Whether the response succeeded (`res.ok`, i.e., `200–299`). */
  ok: boolean;
  /** Request duration in milliseconds. */
  durationMs: number;
  /** Value of the `Content-Type` header, or `null`. */
  contentType?: string | null;
  /** Correlation ID from the `x-request-id` header, or `null`. */
  requestId?: string | null;
  /** Whether the response resulted from a redirect (`res.redirected`). */
  redirected?: boolean;
  /** Parsed response body (recursively sanitized before output). */
  body?: unknown;
}

/**
 * Default key names automatically redacted to `"[REDACTED]"` during sanitization.
 */
const DEFAULT_REDACT_KEYS = [
  "password",
  "token",
  "accessToken",
  "refreshToken",
  "cookie",
  "authorization",
];

/**
 * Determines whether console logging is enabled based on Next.js environment variables.
 *
 * @returns `true` in `development`/`test`, or when `NEXT_PUBLIC_AUTH_DEBUG` / `NEXT_PUBLIC_DEBUG_LOGS` is `"true"`.
 */
function isDebugEnabledByEnv(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_AUTH_DEBUG === "true" ||
    process.env.NEXT_PUBLIC_DEBUG_LOGS === "true"
  );
}

/**
 * General-purpose client logger for React / Next.js applications.
 *
 * Features:
 * - Hierarchical scopes via {@link child};
 * - Recursive sanitization of sensitive fields and circular-reference protection;
 * - Email masking via {@link maskEmail};
 * - Collapsed DevTools groups (`console.groupCollapsed`);
 * - Unified HTTP lifecycle helpers ({@link httpRequest}, {@link httpResponse}, {@link httpError});
 * - External `onError` callback for error-tracking integrations.
 */
export class ClientLogger {
  private readonly scope: string;
  private readonly enabled: boolean;
  private readonly redactSet: Set<string>;
  private readonly onError?: ClientLoggerOptions["onError"];

  /**
   * Creates a new logger instance.
   *
   * @param options - Scope, output flag, redaction list, and error callback configuration.
   */
  constructor(options: ClientLoggerOptions) {
    this.scope = options.scope;
    this.enabled = options.enabled ?? isDebugEnabledByEnv();
    this.redactSet = new Set(
      [...DEFAULT_REDACT_KEYS, ...(options.redactKeys ?? [])].map((k) =>
        k.toLowerCase(),
      ),
    );
    this.onError = options.onError;
  }

  /**
   * Creates a child logger with a nested scope, inheriting `enabled`, redaction rules, and `onError`.
   *
   * @param subScope - Submodule name (for example, `"register"` -> `"auth:register"`).
   * @returns A new {@link ClientLogger} instance.
   */
  child(subScope: string): ClientLogger {
    return new ClientLogger({
      scope: `${this.scope}:${subScope}`,
      enabled: this.enabled,
      redactKeys: Array.from(this.redactSet),
      onError: this.onError,
    });
  }

  /**
   * Masks an email address for safe logging (e.g., `john.doe@example.com` -> `j***@example.com`).
   *
   * @param value - Input email address.
   * @returns Masked email string, or `"***"` if the format is unrecognized.
   */
  static maskEmail(value: string): string {
    const [user, domain] = value.trim().split("@");
    if (!user || !domain) return "***";
    return `${user[0]}***@${domain}`;
  }

  /**
   * Recursively sanitizes a value before logging:
   * - Replaces keys in `redactSet` with `"[REDACTED]"`;
   * - Serializes `Error` instances into a safe object (includes `stack` only when `enabled` is `true`);
   * - Prevents infinite recursion on cyclic graphs using a `WeakSet`.
   *
   * @param value - Arbitrary value to sanitize.
   * @param seen - Set of objects already visited in the current traversal.
   * @returns Safe copy of the value.
   */
  private sanitize(value: unknown, seen = new WeakSet<object>()): unknown {
    if (value === null || typeof value !== "object") return value;
    if (seen.has(value)) return "[Circular]";
    seen.add(value);

    if (value instanceof Error) {
      return {
        name: value.name,
        message: value.message,
        stack: this.enabled ? value.stack : undefined,
      };
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.sanitize(item, seen));
    }

    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (this.redactSet.has(key.toLowerCase())) {
        result[key] = "[REDACTED]";
      } else {
        result[key] = this.sanitize(val, seen);
      }
    }
    return result;
  }

  /**
   * Internal write pipeline: sanitizes the payload, invokes `onError` for `error` logs,
   * and writes a collapsed console group when `enabled` is `true`.
   *
   * @param level - Log severity level.
   * @param message - Log message.
   * @param payload - Optional structured metadata.
   */
  private write(
    level: LogLevel,
    message: string,
    payload?: Record<string, unknown>,
  ): void {
    const safePayload = payload
      ? (this.sanitize(payload) as Record<string, unknown>)
      : undefined;

    if (level === "error" && this.onError) {
      this.onError({
        scope: this.scope,
        message,
        payload: safePayload ?? {},
      });
    }

    if (!this.enabled) return;

    const tag = `[${this.scope}] ${message}`;
    const consoleFn =
      level === "debug"
        ? console.debug
        : level === "info"
          ? console.info
          : level === "warn"
            ? console.warn
            : console.error;

    if (!safePayload || Object.keys(safePayload).length === 0) {
      consoleFn(tag);
      return;
    }

    console.groupCollapsed(tag);
    for (const [key, val] of Object.entries(safePayload)) {
      consoleFn(`${key}:`, val);
    }
    console.groupEnd();
  }

  /** Logs a diagnostic message (`console.debug`). */
  debug(message: string, payload?: Record<string, unknown>): void {
    this.write("debug", message, payload);
  }

  /** Logs an informational message (`console.info`). */
  info(message: string, payload?: Record<string, unknown>): void {
    this.write("info", message, payload);
  }

  /** Logs a warning (`console.warn`). */
  warn(message: string, payload?: Record<string, unknown>): void {
    this.write("warn", message, payload);
  }

  /** Logs an error (`console.error`) and triggers `onError` if configured. */
  error(message: string, payload?: Record<string, unknown>): void {
    this.write("error", message, payload);
  }

  /**
   * Logs the start of an HTTP request with its base metadata.
   *
   * @param ctx - Outgoing request context.
   */
  httpRequest(ctx: HttpLogContext): void {
    this.info("http.request", {
      method: ctx.method,
      url: ctx.url,
      credentials: ctx.credentials,
      headers: ctx.headers,
      ...ctx.meta,
    });
  }

  /**
   * Logs the completion of an HTTP request: `http.success` (`info`) for `2xx` or `http.rejected` (`warn`) otherwise.
   *
   * @param req - Outgoing request context.
   * @param res - Incoming response context.
   */
  httpResponse(req: HttpLogContext, res: HttpResponseLogContext): void {
    const level: LogLevel = res.ok ? "info" : "warn";
    this.write(level, res.ok ? "http.success" : "http.rejected", {
      request: {
        method: req.method,
        url: req.url,
        credentials: req.credentials,
        ...req.meta,
      },
      response: {
        status: res.status,
        statusText: res.statusText,
        ok: res.ok,
        durationMs: res.durationMs,
        contentType: res.contentType ?? null,
        requestId: res.requestId ?? null,
        redirected: res.redirected ?? false,
      },
      body: res.body,
    });
  }

  /**
   * Logs a network failure or unexpected exception during an HTTP request.
   *
   * @param req - Outgoing request context.
   * @param error - Caught error value.
   * @param durationMs - Elapsed time until failure in milliseconds.
   */
  httpError(
    req: HttpLogContext,
    error: unknown,
    durationMs: number,
  ): void {
    this.error("http.error", {
      request: {
        method: req.method,
        url: req.url,
        credentials: req.credentials,
        ...req.meta,
      },
      durationMs,
      error,
    });
  }
}

/** Root application logger instance from which scoped `.child(...)` loggers should be derived. */
export const appLogger = new ClientLogger({ scope: "app" });