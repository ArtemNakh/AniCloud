import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthRequest, AuthUser } from '../types/auth-request.type.js';

/**
 * Extracts the authenticated user attached to `request.user` by upstream guards.
 *
 * Expects `JwtAuthGuard` to populate `request.user` with {@link ITokenPayload}
 * and optionally `AccessGuard` to replace it with the loaded database entity
 * (`IUser`) when role or permission checks run.
 *
 * @throws {UnauthorizedException} If `request.user` is missing on a protected route.
 *
 * @example
 * // 1. Basic usage with the union type (`IUser | ITokenPayload`)
 * \@Authorize({ roles: [RoleName.ADMINCONTENT] })
 * \@Post(':id/vote')
 * vote(@CurrentUser() user: AuthUser) {
 *   const userId = extractUserId(user);
 *   return { userId };
 * }
 *
 * @example
 * // 2. Narrowed database entity when `AccessGuard` has loaded `roles` / `permissions`
 * \@Authorize({ permissions: [Permission.APPROVALS_VOTE] })
 * \@Get('profile')
 * getProfile(@CurrentUser() user: IUser) {
 *   return user;
 * }
 *
 * @example
 * // 3. JWT payload on routes where `AccessGuard` does not hit the DB
 * \@Authorize({})
 * \@Get('me/claims')
 * getClaims(@CurrentUser() payload: ITokenPayload) {
 *   return payload.sub;
 * }
 *
 * @example
 * // 4. With the `extractUserId` helper (safe for both `IUser` and `ITokenPayload`)
 * \@Post(':id/cancel')
 * cancel(
 *   \@Param('id', ParseIntPipe) id: number,
 *   \@CurrentUser() user: AuthUser,
 * ) {
 *   return this.votingService.cancelRequest(id, extractUserId(user));
 * }
 *
 * @example
 * // 5. Combined with `@Req()` when you also need headers, IP, or request metadata
 * \@Post('audit')
 * audit(
 *   \@Req() req: AuthRequest,
 *   \@CurrentUser() user: AuthUser,
 * ) {
 *   return { ip: req.ip, userId: extractUserId(user) };
 * }
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const request = ctx.switchToHttp().getRequest<AuthRequest>();
    if (!request.user) {
      throw new UnauthorizedException(
        'Authenticated user not found on request',
      );
    }

    return request.user;
  },
);
