import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TokenProvider } from '../../../tokens/provider/TokenProvider.js';
import { IS_PUBLIC_KEY } from '../decorators/access.decorator.js';
import { ITokenPayload } from '../../../tokens/provider/TokensProvider.interface.js';

/**
 * Guard that authenticates incoming HTTP requests using a JWT Bearer access token.
 *
 * Skips verification for routes or controllers marked with `@Public()`, extracts the
 * Bearer token from the `Authorization` header, verifies it via `TokenProvider`, and
 * attaches the decoded {@link ITokenPayload} to `request.user`.
 *
 * @example
 * \@Controller('films')
 * \@UseGuards(JwtAuthGuard, AccessGuard)
 * export class FilmsController {
 *   \@Public()
 *   \@Get('public')
 *   getPublicFilms() {
 *     return [];
 *   }
 *
 *   \@Get('protected')
 *   getProtectedFilms(\@Req() req: { user: ITokenPayload }) {
 *     return req.user;
 *   }
 * }
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(JwtAuthGuard.name);
  /**
   * Initializes `JwtAuthGuard` with metadata reflection and token verification dependencies.
   *
   * @param reflector - NestJS metadata reader used to check `@Public()` metadata.
   * @param tokenProvider - Service responsible for verifying JWT access tokens.
   */
  constructor(
    private readonly reflector: Reflector,
    private readonly tokenProvider: TokenProvider,
  ) {}

  /**
   * Validates the Bearer token from the request and populates `request.user`.
   *
   * Execution flow:
   * 1. Allows requests marked with `@Public()` on the handler or controller.
   * 2. Extracts the token from `Authorization: Bearer <token>`.
   * 3. Verifies the token via `TokenProvider.verifyAccessToken` and stores the payload in `request.user`.
   *
   * @param context - Current NestJS execution context wrapping the HTTP request.
   * @returns `true` if the route is public or the access token is valid.
   * @throws {UnauthorizedException} If the `Authorization` header is missing/malformed or the token is invalid/expired.
   */
  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractBearerToken(request.headers?.authorization);

    if (!token) {
      this.logger.warn(
        `Missing or invalid Authorization header on ${request.method} ${request.originalUrl}`,
      );
      throw new UnauthorizedException(
        'Missing or invalid Authorization header',
      );
    }

    try {
      const payload = this.tokenProvider.verifyAccessToken(
        token,
      ) as ITokenPayload;
      request.user = payload;
      this.logger.debug(
        `Authenticated user=${payload.sub} on ${request.method} ${request.originalUrl}`,
      );
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }

  /**
   * Extracts the raw JWT string from an `Authorization` header value.
   *
   * Expects the `Bearer <token>` scheme (case-insensitive scheme name) and ignores
   * headers that do not contain both a scheme and a token value.
   *
   * @param authHeader - Raw `Authorization` header string from the incoming request.
   * @returns The extracted token string, or `undefined` if the header is missing or invalid.
   */
  private extractBearerToken(authHeader?: string): string | undefined {
    if (!authHeader) {
      return undefined;
    }

    const [scheme, token] = authHeader.trim().split(/\s+/);
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      return undefined;
    }

    return token;
  }
}
