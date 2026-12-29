import { Injectable, Logger } from '@nestjs/common';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service.js';
import { TokenProvider } from '../tokens/provider/TokenProvider.js';
import { HashService } from '../lib/common/HashService.js';
import { RegisterPayloadDto } from './dto/service/Register.payload.dto.js';
import { ITokenPayload } from '../tokens/provider/TokensProvider.interface.js';
import { TokensService } from '../tokens/tokens.service.js';
import { IRole } from '../roles/entities/role.interface.js';
import { LoginPayloadDto } from './dto/service/Login.payload.dto.js';
import { TokenPayloadDto } from '../lib/common/DTOs/TokenPayload.dto.js';
import { CurrentUserDto } from '../lib/common/DTOs/CurrentUser.dto.js';

/**
 * Handles authentication flows including user registration, credential login,
 * refresh token rotation, and logout.
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  /**
   * Initializes `AuthService`
   *
   * @param tokenProvider - Service responsible for signing and verifying access and refresh tokens.
   * @param hashService - Service used to compare plain-text passwords against stored hashes.
   * @param usersService - Service for querying and creating user accounts.
   * @param tokensService - Service managing persisted refresh tokens/sessions.
   */
  constructor(
    private readonly tokenProvider: TokenProvider,
    private readonly hashService: HashService,
    private readonly usersService: UsersService,
    private readonly tokensService: TokensService,
  ) {}

  /**
   * Fetches and maps the profile of the currently authenticated user.
   *
   * Looks up the user by identifier via {@link UsersService.findById}, logs a
   * warning if no matching record exists, and normalizes role names into a
   * string array for {@link CurrentUserDto}.
   *
   * @param userId - Identifier of the authenticated user extracted from the session or JWT.
   * @returns Serialized profile data for the current user.
   * @throws {UnauthorizedException} If no user record matches the given `userId`.
   */
  async me(userId: number): Promise<CurrentUserDto> {
    const user = await this.usersService.findById(userId);

    if (!user) {
      this.logger.warn(`Current user not found: userId=${userId}`);
      throw new UnauthorizedException('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      roles: user.roles?.map((role) => role.name).filter(Boolean) ?? [],
    };
  }

  /**
   * Registers a new user account if the email address is not already taken.
   *
   * Checks for an existing user by email, delegates user creation to `UsersService`,
   * and returns basic profile data for the newly created account.
   *
   * @param dto - Payload containing registration details (`username`, `password`, `email`).
   * @returns A promise resolving to an object with the created user's `id` and `email`.
   * @throws {BadRequestException} If a user with the given email already exists.
   */
  async register(dto: RegisterPayloadDto): Promise<{ message: string }> {
    // 1. Перевірка, чи існує користувач
    const existingUser = await this.usersService.findByEmail(dto.email);
    if (existingUser) {
      this.logger.warn(
        `Registration rejected: email already exists (${dto.email})`,
      );
      throw new BadRequestException('User with this email already exists');
    }
    // 3. Збереження в БД
    await this.usersService.createUser({
      username: dto.username,
      password: dto.password,
      email: dto.email,
    });

    this.logger.log(
      `User registered: email=${dto.email}, username=${dto.username}`,
    );

    return {
      message: 'User registered successfully',
    };
  }

  /**
   * Authenticates a user by email and password and issues token pairs
   *
   * Verifies user existence and password match, generates access and refresh tokens,
   * persists the refresh token via `TokensService`, and returns tokens with user details
   *
   * @param dto - Payload containing login credentials (`email` and `password`).
   * @returns A promise resolving to `accessToken`, `refreshToken`
   * @throws {UnauthorizedException} If the user does not exist or the password is invalid
   */
  async login(dto: LoginPayloadDto): Promise<TokenPayloadDto> {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user) {
      this.logger.warn(`Login failed: user not found for email=${dto.email}`);
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await this.hashService.comparePassword(
      dto.password,
      user.password,
    );

    if (!isPasswordValid) {
      this.logger.warn(
        `Login failed: invalid password for userId=${user.id}, email=${dto.email}`,
      );
      throw new UnauthorizedException('Invalid email or password');
    }

    const roles = user.roles?.map((role) => role.name).filter(Boolean) ?? [];

    const payload: ITokenPayload = {
      sub: user.id,
      ...(roles.length > 0 && { roles }),
    };

    const accessToken = this.tokenProvider.generateAccessToken(payload);
    const refreshToken = this.tokenProvider.generateRefreshToken(user.id);

    await this.tokensService.saveRefreshToken(user.email, refreshToken);

    this.logger.log(
      `User logged in: userId=${user.id}, email=${user.email}, roles=[${roles.join(',')}]`,
    );

    return {
      accessToken,
      refreshToken,
    };
  }

  /**
   * Rotates authentication tokens using a valid refresh token.
   *
   * Verifies the incoming refresh token signature, loads the user with roles,
   * validates the token against the stored hash, issues a new access/refresh pair,
   * and saves the replacement refresh token.
   *
   * @param oldRefreshToken - Refresh token to verify and rotate.
   * @returns A promise resolving to the newly issued `accessToken` and `refreshToken`.
   * @throws {UnauthorizedException} If the token is invalid/expired, the user is not found,
   * or the token does not match the stored token hash.
   */
  async refreshTokens(oldRefreshToken: string): Promise<TokenPayloadDto> {
    // 1. Верифікація старого рефреш-токена (TokenService викине UnauthorizedException, якщо він невалідний)
    const payload = this.tokenProvider.verifyRefreshToken(oldRefreshToken);

    // 2. Пошук користувача в базі та перевірка наявності рефреш-токена
    const user = await this.usersService.findById(Number(payload.sub), {
      relations: { roles: true },
    });
    if (!user) {
      this.logger.warn(
        `Token refresh rejected: user not found for sub=${payload.sub}`,
      );
      throw new UnauthorizedException('Access Denied');
    }

    // 2. Перевірка чи збігається токен з хешем у таблиці tokens
    const isValid = await this.tokensService.validateRefreshToken(
      user.email,
      oldRefreshToken,
    );
    if (!isValid) {
      this.logger.warn(
        `Token refresh rejected: invalid or revoked refresh token for userId=${user.id}`,
      );
      throw new UnauthorizedException('Access Denied');
    }

    // 4. Ротація: генерація нової пари токенів
    const roles =
      user.roles?.map((role: IRole) => role.name).filter(Boolean) ?? [];
    const tokenPayload: ITokenPayload = {
      sub: user.id,
      ...(roles.length > 0 && { roles }),
    };
    const accessToken = this.tokenProvider.generateAccessToken(tokenPayload);
    const newRefreshToken = this.tokenProvider.generateRefreshToken(user.id);

    // 5. Збереження нового хешу в БД
    await this.tokensService.saveRefreshToken(user.email, newRefreshToken);

    this.logger.log(
      `Tokens rotated: userId=${user.id}, roles=[${roles.join(',')}]`,
    );
    return { accessToken, refreshToken: newRefreshToken };
  }

  /**
   * Logs out a user by removing their stored refresh token.
   *
   * @param email - Email address of the user whose refresh token should be removed.
   * @returns A promise resolving to the result of `TokensService.removeRefreshToken`.
   */
  async logout(email: string): Promise<{ message: string }> {
    // Видалення (або занулення) Refresh токена з бази даних
    await this.tokensService.removeRefreshToken(email);

    this.logger.log(
      `User logged out and refresh token revoked: email=${email}`,
    );

    return {
      message: 'Logout user',
    };
  }
}
