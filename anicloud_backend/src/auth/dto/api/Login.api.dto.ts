import { applyDecorators } from '@nestjs/common';
import {
  ApiBody,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  getSchemaPath,
} from '@nestjs/swagger';
import {
  ApiAuthError,
  ApiCommonValidationError,
} from '../../../lib/common/decorators/ApiErrors.js';
import { LoginReqDto } from '../reqeust/Login.req.dto.js';
import { TokenPayloadDto } from '../../../lib/common/DTOs/TokenPayload.dto.js';

export function ApiLogin() {
  return applyDecorators(
    ApiOperation({
      summary: 'Login user',
      description:
        'Authenticates user credentials and issues a pair of JWT tokens ' +
        '(`accessToken` and `refreshToken`).',
    }),
    ApiBody({
      type: LoginReqDto,
      required: true,
      description: 'User login credentials (email/username and password)',
    }),
    ApiExtraModels(TokenPayloadDto),
    ApiOkResponse({
      description: 'Successfully authenticated',
      schema: {
        type: 'object',
        required: ['data', 'message'],
        properties: {
          message: {
            type: 'string',
            example: 'User successfully authenticated',
          },
          data: {
            $ref: getSchemaPath(TokenPayloadDto),
          },
        },
      },
    }),
    ApiCommonValidationError({
      description:
        'Validation failed for credentials or unknown properties are present',
      messages: [
        'Password should not be empty',
        'Password must be at least 6 characters long',
        'Password must be a string',
      ],
    }),
    ApiAuthError(),
  );
}
