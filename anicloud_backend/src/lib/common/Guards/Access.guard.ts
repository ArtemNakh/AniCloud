import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UsersService } from '../../../users/users.service.js';
import {
  ACCESS_METADATA_KEY,
  AccessOptions,
  IS_PUBLIC_KEY,
} from '../decorators/access.decorator.js';
import { extractUserId } from '../types/auth-request.type.js';

/**
 * Guard that enforces role-based and permission-based authorization for authenticated requests.
 *
 * Reads metadata defined by `@Public()` and `@Authorize()` on the route handler or controller class,
 * resolves the current user's roles and permissions from the database via `UsersService`,
 * and attaches the loaded user entity to `request.currentUser` when access is granted.
 * 
 * 
 * 
 * 
 * 
 * 
 * 
 * 
 * 
 * 
 * 
 * 
 * 
 * 
 * * @example
 * // 1. Public route (skips both JwtAuthGuard and AccessGuard)
 * \@Public()
 * @example
 * // 2. Any authenticated user (no roles or permissions specified)
 * @example
 * // 3. Role-based access (at least one listed role is required)
 * \@Authorize({ roles: [RoleName.ADMINUSER, RoleName.ADMINCONTENT] })
 * @example
 * // 4. Permission-based access (at least one listed permission is required)
 * \@Authorize({ permissions: [Permission.USERS_CREATE] })
 * @example
 * // 5. Combined roles and permissions with default match: 'any' (role OR permission)
 * \@Authorize({
 *   roles: [RoleName.ADMINUSER],
 *   permissions: [Permission.USERS_DELETE],
 * })
 * @example
 * // 6. Combined roles and permissions with match: 'all' (role AND permission required)
 * \@Authorize({
 *   roles: [RoleName.ADMINUSER],
 *   permissions: [Permission.ROLES_MANAGE],
 *   match: 'all',
 * })
 * }
 




*/
@Injectable()
export class AccessGuard implements CanActivate {
  private readonly logger = new Logger(AccessGuard.name);
  /**
   * Initializes `AccessGuard` with metadata reflection and user lookup dependencies.
   *
   * @param reflector - NestJS metadata reader used to inspect `@Public()` and `@Authorize()` options.
   * @param usersService - Service used to load the user along with `roles` and `roles.permissions`.
   */
  constructor(
    private readonly reflector: Reflector,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Evaluates whether the incoming request is allowed to proceed to the route handler.
   *
   * Execution flow:
   * 1. Allows requests marked with `@Public()`.
   * 2. Verifies that `request.user` was populated by an upstream authentication guard (such as `JwtAuthGuard`).
   * 3. Reads `@Authorize()` metadata (`roles`, `permissions`, `match`). If no roles or permissions are required,
   *    allows any authenticated user.
   * 4. Loads the user from the database with nested `roles.permissions` relations and checks role/permission
   *    conditions according to `match` (`'any'` by default, or `'all'`).
   * 5. Attaches `dbUser` to `request.currentUser` and returns `true`.
   *
   * @param context - Current NestJS execution context wrapping the HTTP request.
   * @returns `true` if the user is authorized to access the endpoint.
   * @throws {UnauthorizedException} If the user is unauthenticated, has an invalid ID, or is not found.
   * @throws {ForbiddenException} If the user lacks the required roles or permissions.
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const authUser = request.user;

    if (!authUser) {
      this.logger.warn(
        `Missing request.user on ${request.method} ${request.originalUrl}`,
      );
      throw new UnauthorizedException('User is not authenticated');
    }

    const accessOptions = this.reflector.getAllAndOverride<
      AccessOptions | undefined
    >(ACCESS_METADATA_KEY, [context.getHandler(), context.getClass()]);

    const requiredRoles = accessOptions?.roles ?? [];
    const requiredPermissions = accessOptions?.permissions ?? [];

    // Якщо @Authorize() не передано або списки ролей/прав порожні — достатньо валідного JWT
    if (requiredRoles.length === 0 && requiredPermissions.length === 0) {
      return true;
    }

    const userId = extractUserId(authUser);
    if (!userId || Number.isNaN(userId)) {
      this.logger.warn(
        `Invalid user identifier in token on ${request.method} ${request.originalUrl}`,
      );
      throw new UnauthorizedException('Invalid user identifier in token');
    }

    const dbUser = await this.usersService.findById(userId, {
      relations: {
        roles: {
          permissions: true,
        },
      },
    });

    if (!dbUser) {
      this.logger.warn(
        `User user=${userId} not found in DB on ${request.method} ${request.originalUrl}`,
      );
      throw new UnauthorizedException('User not found');
    }

    const userRoles = new Set<string>(
      (dbUser.roles ?? []).map((role) => role.name),
    );

    const userPermissions = new Set<string>(
      (dbUser.roles ?? []).flatMap((role) =>
        (role.permissions ?? []).map((perm) => perm.name),
      ),
    );

    const hasRoleAccess =
      requiredRoles.length > 0 &&
      requiredRoles.some((role) => userRoles.has(role));

    const hasPermissionAccess =
      requiredPermissions.length > 0 &&
      requiredPermissions.some((permission) => userPermissions.has(permission));

    const matchMode = accessOptions?.match ?? 'any';

    let isAllowed: boolean;

    if (requiredRoles.length > 0 && requiredPermissions.length > 0) {
      isAllowed =
        matchMode === 'all'
          ? hasRoleAccess && hasPermissionAccess
          : hasRoleAccess || hasPermissionAccess;
    } else if (requiredRoles.length > 0) {
      isAllowed = hasRoleAccess;
    } else {
      isAllowed = hasPermissionAccess;
    }

    if (!isAllowed) {
      this.logger.warn(
        `Access denied for user=${userId} on ${request.method} ${request.originalUrl} (match=${matchMode})`,
      );
      throw new ForbiddenException('Insufficient permissions');
    }

    request.currentUser = dbUser;
    this.logger.debug(
      `Access granted for user=${userId} on ${request.method} ${request.originalUrl}`,
    );
    return true;
  }
}
