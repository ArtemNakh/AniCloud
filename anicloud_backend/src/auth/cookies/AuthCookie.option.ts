// src/modules/auth/cookies/auth-cookie.options.ts
import type { CookieOptions } from 'express';

/**
 * Normalized configuration values used to build Express cookie options for auth tokens.
 */
export interface AuthCookieConfig {
  /** Enables production-grade cookie flags (`secure` and cross-site `sameSite`). */
  isProduction: boolean;
  /** Optional `Domain` attribute shared across subdomains. */
  domain?: string;
  /** Lifetime of the access token cookie in milliseconds. */
  accessMaxAgeMs: number;
  /** Lifetime of the refresh token cookie in milliseconds. */
  refreshMaxAgeMs: number;
  /** Request path scope for the refresh token cookie. */
  refreshPath: string;
}

/**
 * Builds Express cookie options for the short-lived `access_token` cookie.
 *
 * Always sets `httpOnly: true` and `path: '/'` so the token is sent on API calls
 * while remaining inaccessible to client-side JavaScript. Uses `sameSite: 'none'`
 * in production for cross-site deployments and `'lax'` in non-production environments.
 *
 * @param config - Resolved authentication cookie configuration.
 * @returns Express {@link CookieOptions} for the access token cookie.
 */
export function buildAccessCookieOptions(config: AuthCookieConfig): CookieOptions {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.isProduction ? 'none' : 'lax', // для cross-site доменів у проді; для same-site/BFF краще 'lax'
    domain: config.domain,
    path: '/',
    maxAge: config.accessMaxAgeMs,
  };
}

/**
 * Builds Express cookie options for the long-lived `refresh_token` cookie.
 *
 * Always sets `httpOnly: true` and scopes the cookie to `config.refreshPath` to
 * minimize exposure outside token rotation endpoints. Uses `sameSite: 'none'`
 * in production for cross-site deployments and `'lax'` in non-production environments.
 *
 * @param config - Resolved authentication cookie configuration.
 * @returns Express {@link CookieOptions} for the refresh token cookie.
 */
export function buildRefreshCookieOptions(config: AuthCookieConfig): CookieOptions {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.isProduction ? 'none' : 'lax',
    domain: config.domain,
    path: config.refreshPath,
    maxAge: config.refreshMaxAgeMs,
  };
}