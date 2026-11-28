import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterReqDto } from './dto/reqeust/Register.req.dto.js';
import { LoginReqDto } from './dto/reqeust/Login.req.dto.js';
import { IApiResponse } from '../lib/common/api-response.interface.js';
import { TokenPayloadDto } from '../lib/common/DTOs/TokenPayload.dto.js';
import { ApiStandardResponse } from '../lib/common/decorators/ApiStandard.doc.js';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { ApiDescriptionEndpoint } from '../lib/common/decorators/ApiDescriptionEndpoint.doc.js';
import { RefreshAuthReqDto } from './dto/reqeust/RefreshAuth.req.dto.js';
import { LogoutReqDto } from './dto/reqeust/Logout.req.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Registration a new user into system
   *
   * Validate input data, create user account with default role
   *
   * @param dto- Data for registration user
   * @returns Return promuse with user data
   *
   * @throws {ConflictException} User with such data already exist
   * @throws {BadRequestException} Input data didn`t pass validation
   */
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiDescriptionEndpoint({
    summary: 'Register a new user',
    description:
      'Validates registration payload, checks for duplicate accounts, and creates a new user with the default role.',
    successMessage: 'User successfully created',
    bodyType: RegisterReqDto,
    conflictDescription: 'User with such email or username already exists',
  })
  @ApiStandardResponse('User registration', 'User successfully created')
  async register(@Body() dto: RegisterReqDto): Promise<IApiResponse> {
    await this.authService.register(dto);
    return {
      message: 'User successfully created',
    };
  }

  /**
   * Authenticates an existing user with their credentials.
   *
   * Validates the provided login credentials against stored user records
   * and generates authentication tokens upon success.
   *
   * @param dto - User login credentials
   * @returns A promise resolving to the authentication payload.
   * @throws {UnauthorizedException} If the email does not exist or the password is invalid.
   * @throws {BadRequestException} If the request body fails DTO validation.
   */
  @HttpCode(HttpStatus.OK)
  @Post('login')
  @ApiDescriptionEndpoint({
    summary: 'Login user',
    description: 'User authorization into system',
    successMessage: 'User successfully authenticated',
    bodyType: LoginReqDto,
  })
  @ApiStandardResponse(
    'Successfully authenticated',
    'User successfully authenticated',
    TokenPayloadDto,
  )
  async login(
    @Body() dto: LoginReqDto,
  ): Promise<IApiResponse<TokenPayloadDto>> {
    const result = await this.authService.login(dto);
    return {
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      message: 'User successfully authenticated',
    };
  }

  /**
   * Issues a new pair of access and refresh tokens using a valid refresh token
   *
   * Verifies the provided refresh token
   * and returns refreshed authentication tokens
   *
   * @param refreshToken - Refresh token extracted from the request body
   * @returns A promise resolving to the new authentication tokens
   * @throws {UnauthorizedException} If the refresh token is missing, malformed, expired, or revoked
   * @throws {ForbiddenException} If the associated user account is inactive or restricted
   */
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  @ApiDescriptionEndpoint({
    summary: 'Refresh user authorization',
    description: 'Refresh access and refresh token by refresh token',
    successMessage: 'Tokens were successfully refreshed',
    bodyType: RefreshAuthReqDto,
  })
  @ApiStandardResponse(
    'Refresh tokens',
    'Tokens were successfully refreshed',
    TokenPayloadDto,
  )
  async refreshTokens(
    @Body() payload: RefreshAuthReqDto,
  ): Promise<IApiResponse<TokenPayloadDto>> {
    const { refreshToken } = payload;
    const result = await this.authService.refreshTokens(refreshToken);
    return {
      data: {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      message: 'Tokens were successfully refreshed',
    };
  }

  /**
   * Logs out a user by invalidating or clearing their active refresh token / session
   *
   * Revokes or removes stored session/refresh state associated with the given email
   * so future token refreshes with previous refresh tokens are rejected.
   *
   * @param email - Email address of the user logging out, extracted from the request body
   * @returns A promise resolving once the logout operation completes
   * @throws {NotFoundException} If no user is found for the provided email (
   * @throws {UnauthorizedException} If the request is unauthorized or missing required auth context
   */
  @HttpCode(HttpStatus.OK)
  @Post('logout')
  @ApiDescriptionEndpoint({
    summary: 'Logout user',
    description: 'Deleted refresh token from auth',
    successMessage: 'User logout',
    bodyType: LogoutReqDto,
  })
  @ApiStandardResponse('User logout', 'user logout')
  async logout(@Body() payload: LogoutReqDto): Promise<IApiResponse> {
    const { email } = payload;
    await this.authService.logout(email);
    return {
      message: 'User logout',
    };
  }
}
