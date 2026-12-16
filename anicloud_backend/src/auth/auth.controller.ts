import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterReqDto } from './dto/reqeust/Register.req.dto.js';
import { LoginReqDto } from './dto/reqeust/Login.req.dto.js';
import { IApiResponse } from '../lib/common/api-response.interface.js';
import { TokenPayloadDto } from '../lib/common/DTOs/TokenPayload.dto.js';

// import { ApiDescriptionEndpoint } from '../lib/common/decorators/ApiDescriptionEndpoint.doc.js';
import { RefreshAuthReqDto } from './dto/reqeust/RefreshAuth.req.dto.js';
import { LogoutReqDto } from './dto/reqeust/Logout.req.dto.js';
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  // @ApiDescriptionEndpoint({
  //   summary: 'Register a new user',
  //   description:
  //     'Validates registration payload, checks for duplicate accounts, and creates a new user with the default role.',
  //   bodyType: RegisterReqDto,
  //   status: HttpStatus.CREATED,
  //   response: {
  //     message: 'User registration',
  //     description: 'User successfully created',
  //   },
  //   conflictDescription: 'User with such email or username already exists',
  // })
  async register(@Body() dto: RegisterReqDto): Promise<IApiResponse> {
    await this.authService.register(dto);
    return {
      message: 'User successfully created',
    };
  }

  @HttpCode(HttpStatus.OK)
  @Post('login')
  // @ApiDescriptionEndpoint({
  //   summary: 'Login user',
  //   description: 'User authorization into system',
  //   status: HttpStatus.OK,
  //   bodyType: LoginReqDto,
  //   response: {
  //     description: 'Successfully authenticated',
  //     message: 'User successfully authenticated',
  //     dto: TokenPayloadDto,
  //   },
  //   requiresAuth: true,
  //   badResponse: {
  //     description: 'Validation failed for password field or unknown properties',
  //     messages: [
  //       'property p1assword should not exist',
  //       'Password should not be empty',
  //       'Password must be at least 6 characters long',
  //       'Password must be a string',
  //     ],
  //   },
  // })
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

  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  // @ApiDescriptionEndpoint({
  //   summary: 'Refresh user authorization',
  //   description: 'Refresh access and refresh token by refresh token',
  //   bodyType: RefreshAuthReqDto,
  //   status: HttpStatus.OK,
  //   response: {
  //     description: 'Refresh tokens',
  //     message: 'Tokens were successfully refreshed',
  //     dto: TokenPayloadDto,
  //   },
  // })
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

  @HttpCode(HttpStatus.OK)
  @Post('logout')
 
  async logout(@Body() payload: LogoutReqDto): Promise<IApiResponse> {
    const { email } = payload;
    await this.authService.logout(email);
    return {
      message: 'User logout',
    };
  }
}
