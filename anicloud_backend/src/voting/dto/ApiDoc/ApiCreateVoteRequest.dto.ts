import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  getSchemaPath,
} from '@nestjs/swagger';
import { CreateVotingRequestBodyDto } from '../request/CreateVotingRequest.body.dto.js';
import {
  ApiAuthError,
  ApiCommonValidationError,
  ApiForbiddenError,
} from '../../../lib/common/decorators/ApiErrors.js';
import { ApprovalRequestResponseDto } from '../response/ApprovalRequest.response.dto.js';

export function ApiCreateVoteRequest() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Create a voting request',
      description:
        'Creates a new change approval (voting) request using the authenticated administrator ' +
        'from the JWT token (`createdBy = Number(user.sub)`) and returns the created request.',
    }),
    ApiBody({
      type: CreateVotingRequestBodyDto,
      required: true,
      description:
        'Administrator input all necessary data and action that need make ',
    }),
    ApiExtraModels(ApprovalRequestResponseDto),
    ApiOkResponse({
      description: 'Voting request created successfully',
      schema: {
        properties: {
          message: {
            type: 'string',
            example: 'Approval request created successfully',
          },
          data: {
            type: 'array',
            items: { $ref: getSchemaPath(ApprovalRequestResponseDto) },
          },
        },
      },
    }),
    ApiCommonValidationError({
      description: 'Invalid input data',
      messages: ['status must be a valid enum value'],
    }),
    ApiAuthError(),
    ApiForbiddenError({
      description:
        'Access allowed only to administrators with the appropriate permissions',
    }),
  );
}
