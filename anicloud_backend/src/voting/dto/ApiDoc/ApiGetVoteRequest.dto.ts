import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

export function ApiGetVotingRequest() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Get voting request by ID',
      description:
        'Returns detailed information about a single approval/voting request by its ID, including creator and votes. Available to administrators only.',
    }),
    ApiParam({
      name: 'id',
      type: Number,
      description: 'Unique identifier of the voting request',
      example: 1,
    }),
    ApiOkResponse({
      description: 'Voting request retrieved successfully',
    }),
    ApiBadRequestResponse({
      description: 'Invalid request ID parameter (must be an integer)',
    }),
    ApiUnauthorizedResponse({
      description: 'Unauthorized',
    }),
    ApiForbiddenResponse({
      description:
        'Access allowed only to administrators with the appropriate permissions',
    }),
    ApiNotFoundResponse({
      description: 'Voting request not found',
    }),
  );
}
