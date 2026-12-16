import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  getSchemaPath,
} from '@nestjs/swagger';
import { ApprovalStatus } from '../../entities/ApprovalRequest.interface.js';
import {
  ApiAuthError,
  ApiCommonValidationError,
  ApiForbiddenError,
} from '../../../lib/common/decorators/ApiErrors.js';
import CancelRequestResponseDto from '../response/CancelRequest.response.dto.js';
import { ApprovalRequestResponseDto } from '../response/ApprovalRequest.response.dto.js';

export function ApiCancelRequest() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Cancel a pending approval request (author only)',
      description:
        'Cancels an active approval request with the specified `id` and transitions its status to `REJECTED`.\n\n' +
        '**Rules and constraints:**\n' +
        '- Runs inside a database transaction with a pessimistic write lock (`pessimistic_write`).\n' +
        '- Only the **creator of the request** may cancel it (`request.createdBy.id === currentUser.id`).\n' +
        '- Cancellation is allowed only when the request status is `PENDING` (already approved or rejected requests cannot be cancelled).',
    }),
    ApiParam({
      name: 'id',
      type: Number,
      required: true,
      example: 15,
      description: 'Unique numeric identifier of the approval request',
    }),
    ApiExtraModels(ApprovalRequestResponseDto),
    ApiOkResponse({
      description:
        'Approval request successfully cancelled and transitioned to `REJECTED`',
      schema: {
        type: 'object',
        required: ['data', 'message'],
        properties: {
          data: {
            $ref: getSchemaPath(CancelRequestResponseDto),
          },
          message: {
            type: 'string',
            example: 'Request was rejected',
            description: 'Status message describing the operation result',
          },
        },
        example: {
          data: {
            requestId: 15,
            status: ApprovalStatus.REJECTED,
          },
          message: 'Request was rejected',
        },
      },
    }),
    ApiCommonValidationError({
      description:
        'Invalid `:id` route parameter (not an integer) or the request is no longer in `PENDING` status',
      messages: ['Cannot cancel request with status APPROVED'],
    }),
    ApiAuthError(),
    ApiForbiddenError({
      description:
        'Forbidden: the current user is not the author of this request (or lacks required role/permission)',
    }),
  );
}
