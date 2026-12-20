import { applyDecorators } from '@nestjs/common';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { ApiCommonValidationError } from '../../../lib/common/decorators/ApiErrors.js';
import { LogoutReqDto } from '../reqeust/Logout.req.dto.js';

export function ApiLogout() {
  return applyDecorators(
    ApiOperation({
      summary: 'Logout user',
      description:
        'Revokes active refresh tokens / ends the user session for the account ' +
        'identified by `email`.',
    }),
    ApiBody({
      type: LogoutReqDto,
      required: true,
      description:
        'Payload containing the user email whose session should be terminated',
    }),
    ApiOkResponse({
      description: 'User logged out successfully',
      schema: {
        type: 'object',
        required: ['message'],
        properties: {
          message: {
            type: 'string',
            example: 'User logout',
          },
        },
      },
    }),
    ApiCommonValidationError({
      description: 'Invalid or missing email in request body',
    }),
  );
}
