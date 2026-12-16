import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  getSchemaPath,
} from '@nestjs/swagger';
import { ApprovalRequestResponseDto } from '../response/ApprovalRequest.response.dto.js';
import {
  ApiAuthError,
  ApiCommonValidationError,
  ApiForbiddenError,
} from '../../../lib/common/decorators/ApiErrors.js';

export function ApiGetVotingRequests() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'List of votes to request',
      description:
        'Returns approval requests with optional filtering by status and action type. Available to administrators only.',
    }),
    ApiExtraModels(ApprovalRequestResponseDto),
    ApiOkResponse({
      description: 'Voting requests list retrieved successfully',
      schema: {
        properties: {
          message: {
            type: 'string',
            example: 'Approval requests retrieved successfully',
          },
          data: {
            type: 'array',
            items: { $ref: getSchemaPath(ApprovalRequestResponseDto) },
          },
        },
      },
    }),
    ApiCommonValidationError({
      description: 'Invalid filter parameters in query',
      messages: ['status must be a valid enum value'],
    }),
    ApiAuthError(),
    ApiForbiddenError({
      description:
        'Access allowed only to administrators with the appropriate permissions',
    }),
  );
}
