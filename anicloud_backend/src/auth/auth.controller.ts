import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterReqDto } from './dto/reqeust/Register.req.dto.js';
import { LoginReqDto } from './dto/reqeust/Login.req.dto.js';
import { IApiResponse } from '../lib/common/api-response.interface.js';
import { TokenPayloadDto } from '../lib/common/DTOs/TokenPayload.dto.js';
import { RefreshAuthReqDto } from './dto/reqeust/RefreshAuth.req.dto.js';
import { LogoutReqDto } from './dto/reqeust/Logout.req.dto.js';
import { ApiRegister } from './dto/api/Register.api.dto.js';
import { ApiLogin } from './dto/api/Login.api.dto.js';
import { ApiRefreshToken } from './dto/api/RefreshToken.api.dto.js';
import { ApiLogout } from './dto/api/Logout.api.dto.js';
import { JwtAuthGuard } from '../lib/common/Guards/JwtAuth.guard.js';
import { CurrentUser } from '../lib/common/decorators/GetCurrentUser.decorator.js';
import {
  type AuthUser,
  extractUserId,
} from '../lib/common/types/auth-request.type.js';
import { CurrentUserDto } from '../lib/common/DTOs/CurrentUser.dto.js';
import { AuthCookieService } from './cookies/AuthCookie.service.js';
import type { Response } from 'express';
import { Authorize } from '../lib/common/decorators/access.decorator.js';
import { AccessGuard } from '../lib/common/Guards/Access.guard.js';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly authService: AuthService,
    private readonly authCookieService: AuthCookieService,
  ) {}

  /**
   * Registers a new user account.
   *
   * Validates the registration payload, checks for existing accounts with the same
   * email or username, and delegates account creation with the default role to
   * `AuthService.register()`.
   *
   * @param dto - Registration payload containing user credentials and profile data.
   * @returns Standardized API response confirming account creation (`201 Created`).
   *
   * @throws {BadRequestException} If `dto` fails validation constraints.
   * @throws {ConflictException} If a user with the given email or username already exists.
   */
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiRegister()
  async register(@Body() dto: RegisterReqDto): Promise<IApiResponse> {
    await this.authService.register(dto);
    this.logger.log(
      `User registered: email=${dto.email}, username=${dto.username}`,
    );
    return {
      message: 'User successfully created',
    };
  }

  /**
   * Authenticates a user and issues access and refresh JWT tokens.
   *
   * Validates login credentials via `LoginReqDto`, delegates authentication to
   * `AuthService.login()`, and records a concise audit log entry without
   * exposing passwords or token values.
   *
   * @param dto - User login credentials.
   * @returns Standardized API response containing `accessToken` and `refreshToken` (`TokenPayloadDto`).
   *
   * @throws {BadRequestException} If `dto` fails validation or contains unknown properties.
   * @throws {UnauthorizedException} If credentials are invalid or authentication fails.
   */
  @HttpCode(HttpStatus.OK)
  @Post('login')
  @ApiLogin()
  async login(
    @Body() dto: LoginReqDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<IApiResponse<TokenPayloadDto>> {
    const result = await this.authService.login(dto);

    this.authCookieService.setAuthCookies(res, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    });
    this.logger.log(`User authenticated: identifier=${dto.email}`);

    return {
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      message: 'User successfully authenticated',
    };
  }

  /**
   * Rotates access and refresh JWT tokens using a valid refresh token.
   *
   * Extracts `refreshToken` from `RefreshAuthReqDto`, delegates token validation
   * and rotation to `AuthService.refreshTokens()`, and writes a concise audit log
   * entry without exposing token values.
   *
   * @param payload - Request body containing the refresh token.
   * @returns Standardized API response with newly issued `accessToken` and `refreshToken` (`TokenPayloadDto`).
   *
   * @throws {BadRequestException} If `payload` fails DTO validation.
   * @throws {UnauthorizedException} If the refresh token is invalid, expired, or revoked.
   */
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  @ApiRefreshToken()
  async refreshTokens(
    @Body() payload: RefreshAuthReqDto,
  ): Promise<IApiResponse<TokenPayloadDto>> {
    const { refreshToken } = payload;
    const result = await this.authService.refreshTokens(refreshToken);

    this.logger.log('Auth tokens refreshed');

    return {
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      message: 'Tokens were successfully refreshed',
    };
  }

  /**
   * Retrieves the profile of the currently authenticated user.
   *
   * Protected by {@link JwtAuthGuard}, which validates the access token cookie
   * and attaches the authenticated user or token payload to the request.
   * Extracts the user identifier via {@link extractUserId}, loads the user
   * record through {@link AuthService.me}, and returns it in the standard API
   * response envelope.
   *
   * @param user - Authenticated user entity or JWT payload extracted by {@link CurrentUser}.
   * @returns Standardized API response containing the current user's {@link CurrentUserDto}.
   * @throws {UnauthorizedException} If the access token is missing/invalid or the user no longer exists.
   */
  @Get('me')
  @UseGuards(JwtAuthGuard, AccessGuard)
  @Authorize({})
  async me(
    @CurrentUser() user: AuthUser,
  ): Promise<IApiResponse<CurrentUserDto>> {
    const userId = Number(user.sub);

    const currentUser = await this.authService.me(userId);
    console.log('currentuser');

    return {
      data: currentUser,
      message: 'Current user fetched successfully',
    };
  }

  /**
   * Logs out a user and invalidates their active session.
   *
   * Extracts `email` from `LogoutReqDto`, delegates session revocation to
   * `AuthService.logout()`, and writes a concise audit log entry.
   *
   * @param payload - Request body containing the email of the user logging out.
   * @returns Standardized API response confirming logout (`200 OK`).
   *
   * @throws {BadRequestException} If `payload` fails DTO validation.
   * @throws {NotFoundException} If no user exists with the given `email`.
   */
  @HttpCode(HttpStatus.OK)
  @Post('logout')
  @ApiLogout()
  async logout(@Body() payload: LogoutReqDto): Promise<IApiResponse> {
    const { email } = payload;
    await this.authService.logout(email);

    this.logger.log(`User logged out: email=${email}`);

    return {
      message: 'User logout',
    };
  }
}
