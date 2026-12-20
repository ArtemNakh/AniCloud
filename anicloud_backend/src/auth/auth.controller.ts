import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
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

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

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
  ): Promise<IApiResponse<TokenPayloadDto>> {
    const result = await this.authService.login(dto);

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
