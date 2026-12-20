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
import { RefreshAuthReqDto } from '../reqeust/RefreshAuth.req.dto.js';
import { TokenPayloadDto } from '../../../lib/common/DTOs/TokenPayload.dto.js';

export function ApiRefreshToken() {
  return applyDecorators(
    ApiOperation({
      summary: 'Refresh user authorization',
      description:
        'Validates a refresh token, rotates the session, and issues a new pair ' +
        'of JWT tokens (`accessToken` and `refreshToken`).',
    }),
    ApiBody({
      type: RefreshAuthReqDto,
      required: true,
      description: 'Refresh token payload used to obtain a new token pair',
    }),
    ApiExtraModels(TokenPayloadDto),
    ApiOkResponse({
      description: 'Tokens were successfully refreshed',
      schema: {
        type: 'object',
        required: ['data', 'message'],
        properties: {
          message: {
            type: 'string',
            example: 'Tokens were successfully refreshed',
          },
          data: {
            $ref: getSchemaPath(TokenPayloadDto),
          },
        },
      },
    }),
    ApiCommonValidationError({
      description: 'Invalid or missing refresh token in request body',
    }),
    ApiAuthError(),
  );
}
