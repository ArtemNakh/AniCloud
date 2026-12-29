import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response } from 'express';
import {
  buildAccessCookieOptions,
  buildRefreshCookieOptions,
  type AuthCookieConfig,
} from './AuthCookie.option.js';

/**
 * Canonical cookie names used to store authentication JWT pairs.
 */
export const AUTH_COOKIE_NAMES = {
  /** Short-lived JWT access token cookie. */
  ACCESS: 'access_token',
  /** Long-lived JWT refresh token cookie used for token rotation. */
  REFRESH: 'refresh_token',
} as const;

/**
 * Pair of issued JWT tokens required to populate authentication cookies.
 */
export interface AuthTokenPair {
  /** Signed access token string. */
  accessToken: string;
  /** Signed refresh token string. */
  refreshToken: string;
}

/**
 * Manages setting and clearing `HttpOnly` authentication cookies on Express responses.
 *
 * Reads TTLs, cookie domain, environment flags, and refresh path from `ConfigService`
 * once during construction and reuses the normalized {@link AuthCookieConfig} across
 * `setAuthCookies` and `clearAuthCookies`.
 */
@Injectable()
export class AuthCookieService {
  private readonly config: AuthCookieConfig;

  /**
   * Initializes the cookie service and resolves configuration defaults from environment variables.
   *
   * Supported configuration keys (with defaults):
   * - `NODE_ENV` (`'development'`) — enables production cookie flags when `'production'`.
   * - `JWT_ACCESS_TTL_SEC` (`900`) — access token lifetime in seconds.
   * - `JWT_REFRESH_TTL_SEC` (`604800`) — refresh token lifetime in seconds (7 days).
   * - `COOKIE_DOMAIN` (`undefined`) — optional cookie domain scope; empty strings normalize to `undefined`.
   * - `AUTH_REFRESH_COOKIE_PATH` (`'/auth/refresh'`) — path scope for the refresh cookie.
   *
   * @param configService - NestJS configuration service providing auth cookie settings.
   */
  constructor(private readonly configService: ConfigService) {
    const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');
    const accessTtlSec = this.configService.get<number>(
      'JWT_ACCESS_TTL_SEC',
      900,
    );
    const refreshTtlSec = this.configService.get<number>(
      'JWT_REFRESH_TTL_SEC',
      60 * 60 * 24 * 7,
    );
    const domain = this.configService.get<string>('COOKIE_DOMAIN');
    const refreshPath = this.configService.get<string>(
      'AUTH_REFRESH_COOKIE_PATH',
      '/auth/refresh',
    );

    this.config = {
      isProduction: nodeEnv === 'production',
      domain: domain || undefined,
      accessMaxAgeMs: accessTtlSec * 1000,
      refreshMaxAgeMs: refreshTtlSec * 1000,
      refreshPath,
    };
  }

  /**
   * Writes both `access_token` and `refresh_token` cookies to the outgoing response.
   *
   * Applies options built by {@link buildAccessCookieOptions} and
   * {@link buildRefreshCookieOptions} so cookie attributes stay consistent with
   * token lifetimes and routing scopes.
   *
   * @param res - Express response object where `Set-Cookie` headers are attached.
   * @param tokens - Newly issued access and refresh JWT pair.
   */
  setAuthCookies(res: Response, tokens: AuthTokenPair): void {
    res.cookie(
      AUTH_COOKIE_NAMES.ACCESS,
      tokens.accessToken,
      buildAccessCookieOptions(this.config),
    );

    res.cookie(
      AUTH_COOKIE_NAMES.REFRESH,
      tokens.refreshToken,
      buildRefreshCookieOptions(this.config),
    );
  }

  /**
   * Clears both authentication cookies on the outgoing response.
   *
   * Matches `httpOnly`, `secure`, `sameSite`, `domain`, and `path` (`/` for access,
   * `refreshPath` for refresh) so browsers remove the stored cookies reliably.
   *
   * @param res - Express response object used to emit clearing `Set-Cookie` headers.
   */
  clearAuthCookies(res: Response): void {
    const accessClearOpts: CookieOptions = {
      httpOnly: true,
      secure: this.config.isProduction,
      sameSite: this.config.isProduction ? 'none' : 'lax',
      domain: this.config.domain,
      path: '/',
    };

    const refreshClearOpts: CookieOptions = {
      httpOnly: true,
      secure: this.config.isProduction,
      sameSite: this.config.isProduction ? 'none' : 'lax',
      domain: this.config.domain,
      path: this.config.refreshPath,
    };

    res.clearCookie(AUTH_COOKIE_NAMES.ACCESS, accessClearOpts);
    res.clearCookie(AUTH_COOKIE_NAMES.REFRESH, refreshClearOpts);
  }
}