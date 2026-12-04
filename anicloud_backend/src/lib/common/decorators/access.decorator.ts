import { SetMetadata } from '@nestjs/common';
import { RoleName } from '../../../roles/entities/role.interface.js';
import { Permission } from '../permissions.enum.js';

/**
 * Metadata key used to store role and permission requirements read by `AccessGuard`.
 */
export const ACCESS_METADATA_KEY = 'access_requirements';

/**
 * Metadata key used to mark routes or controllers as public so `JwtAuthGuard` and `AccessGuard` bypass authentication.
 */
export const IS_PUBLIC_KEY = 'is_public';

/**
 * Configuration options for role-based and permission-based route authorization.
 *
 * @example
 * const options: AccessOptions = {
 *   roles: [RoleName.ADMINUSER],
 *   permissions: [Permission.USERS_CREATE],
 *   match: 'any',
 * };
 */
export interface AccessOptions {
  /** Roles allowed to access the route or controller. */
  roles?: RoleName[];

  /** Permission identifiers allowed to access the route or controller. */
  permissions?: Permission[];

  /**
   * Evaluation mode when both `roles` and `permissions` are provided:
   * - `'any'` (default): grants access if at least one matching role OR permission is present.
   * - `'all'`: requires matching both role and permission criteria.
   */
  match?: 'any' | 'all';
}

/**
 * Marks a route handler or controller class as publicly accessible without a JWT token.
 *
 * When applied, `JwtAuthGuard` and `AccessGuard` skip token and role/permission checks.
 *
 * @returns A NestJS metadata decorator setting `IS_PUBLIC_KEY` to `true`.
 *
 * @example
 * \@Public()
 * \@Get('health')
 * checkHealth() {
 *   return { status: 'ok' };
 * }
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/**
 * Attaches role and/or permission requirements to a route handler or controller class for `AccessGuard`.
 *
 * Defaults `match` to `'any'` when omitted. If neither `roles` nor `permissions` is provided,
 * any authenticated user with a valid token is allowed.
 *
 * @param options - Authorization constraints (`roles`, `permissions`, and `match` mode).
 * @returns A NestJS metadata decorator storing normalized {@link AccessOptions} under `ACCESS_METADATA_KEY`.
 *
 * @example
 * // Role-only check
 * \@Authorize({ roles: [RoleName.ADMINUSER, RoleName.ADMINCONTENT] })
 * \@Get('admin')
 * getAdminData() {}
 *
 * @example
 * // Permission-only check
 * \@Authorize({ permissions: [Permission.USERS_CREATE] })
 * \@Post('users')
 * createUser() {}
 *
 * @example
 * // Combined check requiring both role and permission conditions
 * \@Authorize({
 *   roles: [RoleName.ADMINUSER],
 *   permissions: [Permission.ROLES_MANAGE],
 *   match: 'all',
 * })
 * \@Patch('users/:id/roles')
 * updateRoles() {}
 */
export const Authorize = (options: AccessOptions = {}) =>
  SetMetadata(ACCESS_METADATA_KEY, {
    match: 'any',
    ...options,
  } satisfies AccessOptions);
