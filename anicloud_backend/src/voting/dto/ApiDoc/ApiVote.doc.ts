import { applyDecorators, HttpCode, HttpStatus } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { CastVoteBodyDto } from '../request/CastVote.body.dto.js';
import { VoteResponseDto } from '../response/Vote.response.dto.js';
import {
  ApiAuthError,
  ApiCommonValidationError,
  ApiForbiddenError,
  ApiResourceConflict,
  ApiResourceNotFound,
} from '../../../lib/common/decorators/ApiErrors.js';
import { Vote_RequestResponseDto } from '../response/Vote_Request.response.dto.js';

export default function ApiVote() {
  return applyDecorators(
    HttpCode(HttpStatus.OK),
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Cast a vote on a change approval request',
      description:
        "Records the administrator's vote (`APPROVED` or `REJECTED`) for the request with the specified ID " +
        'inside a transaction using pessimistic locking (`pessimistic_write` / `FOR UPDATE`) ' +
        'to prevent race conditions during concurrent voting.\n\n' +
        '**Decision processing rules:**\n' +
        '- `APPROVED` — records an approval vote. Once the required approval threshold is reached, ' +
        'executes the associated target action and transitions the request status to `APPROVED`.\n' +
        '- `REJECTED` — rejects the request and transitions its status to `REJECTED`.',
    }),
    ApiParam({
      name: 'id',
      type: Number,
      required: true,
      example: 15,
      description: 'Unique numeric identifier of the voting request',
    }),
    ApiBody({
      type: CastVoteBodyDto,
      required: true,
      description:
        'Administrator decision (`APPROVED` / `REJECTED`) and an optional comment',
    }),
    ApiExtraModels(Vote_RequestResponseDto),
    ApiOkResponse({
      description:
        'Vote successfully recorded; returns the updated state of the voting request',
      schema: {
        properties: {
          message: {
            type: 'string',
            example: 'Approval requests retrieved successfully',
          },
          data: {
            items: { $ref: getSchemaPath(Vote_RequestResponseDto) },
          },
        },
      },
    }),
    ApiCommonValidationError({
      description:
        'Invalid `id` format or malformed request body (`CastVoteBodyDto`)',
    }),
    ApiAuthError(),
    ApiForbiddenError({
      description:
        'Insufficient permissions (requires `ADMINCONTENT` role and `APPROVALS_VOTE` permission)',
    }),
    ApiResourceNotFound(),
    ApiResourceConflict(
      'Voting is already finalized or the administrator has already voted on this request',
    ),
  );
}
