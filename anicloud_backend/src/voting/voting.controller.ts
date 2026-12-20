import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { VotingService } from './voting.service.js';
import { IUser } from '../users/entities/user.interface.js';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';
import { CastVoteBodyDto } from './dto/request/CastVote.body.dto.js';
import { GetVotingRequestsQueryDto } from './dto/request/GetVotingRequest.query.dto.js';
import { CreateVotingRequestBodyDto } from './dto/request/CreateVotingRequest.body.dto.js';
import { ApiGetVotingRequests } from './dto/ApiDoc/ApiGetVotingRequest.doc.js';
import { IApiResponse } from '../lib/common/api-response.interface.js';
import { ApprovalRequestResponseDto } from './dto/response/ApprovalRequest.response.dto.js';
import { VoteResponseDto } from './dto/response/Vote.response.dto.js';
import { ApiGetVotingRequest } from './dto/ApiDoc/ApiGetVoteRequest.dto.js';
import ApiVote from './dto/ApiDoc/ApiVote.doc.js';
import { ApiCreateVoteRequest } from './dto/ApiDoc/ApiCreateVoteRequest.dto.js';
import { IApprovalVote } from './entities/ApprovalVote.interface.js';
import { IApprovalRequest } from './entities/ApprovalRequest.interface.js';
import { Vote_RequestResponseDto } from './dto/response/Vote_Request.response.dto.js';
import CancelRequestResponseDto from './dto/response/CancelRequest.response.dto.js';
import { ApiCancelRequest } from './dto/ApiDoc/ApiCancelRequest.dto.js';
import { ITokenPayload } from '../tokens/provider/TokensProvider.interface.js';
import { AccessGuard } from '../lib/common/Guards/Access.guard.js';
import { JwtAuthGuard } from '../lib/common/Guards/JwtAuth.guard.js';
import { Authorize } from '../lib/common/decorators/access.decorator.js';
import type { Request } from 'express';
import { RoleName } from '../roles/entities/role.interface.js';
import { Permission } from '../lib/common/permissions.enum.js';
import { CurrentUser } from '../lib/common/decorators/GetCurrentUser.decorator.js';
import type { AuthUser } from '../lib/common/types/auth-request.type.js';

@Controller('voting')
@UseGuards(JwtAuthGuard, AccessGuard)
export class VotingController {
  private readonly logger = new Logger(VotingController.name);

  constructor(private readonly votingService: VotingService) {}

  /**
   * Список запитів на голосування з опціональною фільтрацією за статусом та типом дії.
   * GET /voting?status=PENDING&actionType=UPDATE_FILM
   */
  @Get()
  // @Authorize({
  //   roles: [RoleName.ADMINCONTENT],
  //   permissions: [Permission.APPROVALS_READ],
  //   match: 'all',
  // })
  @ApiGetVotingRequests()
  async findVotes(
    @Query() query: GetVotingRequestsQueryDto,
  ): Promise<IApiResponse<ApprovalRequestResponseDto[]>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    this.logger.debug(
      `GET /voting requested with filters: status=${query.status ?? 'ALL'}, actionType=${query.actionType ?? 'ALL'}, page=${page}, limit=${limit}`,
    );
    const votes = await this.votingService.findAllRequsts({
      status: query.status,
      actionType: query.actionType,
      page,
      limit,
    });
    return {
      data: votes,
      message: 'Votes was successfully retrain',
    };
  }

  /**
   * Retrieves a single voting/approval request by its numeric ID.
   *
   * @param id - Numeric identifier of the voting request, validated via {@link ParseIntPipe}.
   * @returns The requested approval request record along with creator and vote details.
   * @throws {BadRequestException} If `id` is not a valid integer.
   * @throws {NotFoundException} If no voting request with the given `id` exists.
   */
  @Get(':id')
  // @Authorize({
  //   roles: [RoleName.ADMINCONTENT],
  //   permissions: [Permission.APPROVALS_READ],
  //   match: 'all',
  // })
  @ApiGetVotingRequest()
  async findOneVote(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<IApiResponse<IApprovalRequest>> {
    console.log('vote findone ');
    const requestVote = await this.votingService.findOneRequestVote(id);
    return { data: requestVote, message: 'Vote was successfully found' };
  }

  /**
   * Submits an administrator's vote (`APPROVED` or `REJECTED`) for a change approval request.
   *
   * Execution details:
   * - Parses and validates the `:id` route parameter as an integer via `ParseIntPipe`.
   * - Forwards the decision (`dto.decision`) and optional comment (`dto.comment`) to `VotingService.vote()`.
   * - Executes within a database transaction with a pessimistic write lock on the request record.
   *
   * @remarks
   * - Authorization (`@Authorize`) and extracting the current user ID from `req.user.id`
   *   are temporarily commented out / hardcoded to `adminId: 4` for local development/testing.
   *   Restore `@Authorize(...)` and `req.user.id` before deploying to production.
   * - Contains a debug statement (`console.log('vote vote')`) that should be removed or replaced
   *   with a structured service logger.
   *
   * @param id - Unique identifier of the voting request (positive integer).
   * @param dto - Vote payload containing the decision (`APPROVED` or `REJECTED`) and an optional comment.
   * @param req - HTTP request object carrying the authenticated user (`req.user`).
   * @returns A promise resolving to the updated voting request state (`VoteResponseDto`).
   */
  @Post(':id/vote')
  @HttpCode(HttpStatus.OK)
  // @Authorize({
  //   roles: [RoleName.ADMINCONTENT],
  //   permissions: [Permission.APPROVALS_VOTE],
  //   match: 'all',
  // })
  @Authorize({})
  @ApiVote()
  async vote(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CastVoteBodyDto,
    @CurrentUser() user: AuthUser,
  ): Promise<IApiResponse<Vote_RequestResponseDto>> {
    const adminId = Number(user.sub);

    const votingAndRequest = await this.votingService.vote({
      requestId: id,
      adminId: adminId,
      decision: dto.decision,
      comment: dto.comment,
    });
    this.logger.log(
      `Vote recorded: requestId=${id}, adminId=${adminId}, decision=${dto.decision}`,
    );
    return { data: votingAndRequest, message: 'Vote was took' };
  }

  /**
   * Creates a new change approval (voting) request.
   *
   * Initiates a voting workflow for a target entity with the specified approval
   * and rejection thresholds. Uses the authenticated user's identifier extracted
   * from the JWT payload as the request creator (`createdBy`).
   *
   * @param dto - Request payload defining the action, target, quorum thresholds, and optional expiration.
   * @param user - Authenticated token payload injected by `@CurrentUser()` from `request.user`.
   * @returns Standardized API response containing the created approval request (`ApprovalRequestResponseDto`).
   *
   * @throws {UnauthorizedException} If the request is missing a valid bearer token or user identifier.
   * @throws {ForbiddenException} If the caller lacks the required role or permission (`ADMINCONTENT` / `APPROVALS_VOTE`).
   * @throws {BadRequestException} If `dto` validation fails or `expiresAt` is invalid.
   *
   * @example
   * // POST /voting-requests
   * // Authorization: Bearer <jwt>
   * // Body:
   * // {
   * //   "actionType": "PUBLISH",
   * //   "targetType": "ANIME",
   * //   "targetId": 42,
   * //   "requiredApprovals": 2,
   * //   "requiredRejections": 1,
   * //   "expiresAt": "2026-12-31T23:59:59.000Z"
   * // }
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  // @ApiBearerAuth()
  // @Authorize({
  //   roles: [RoleName.ADMINCONTENT],
  //   permissions: [Permission.APPROVALS_VOTE],
  //   match: 'all',
  // })
  @ApiCreateVoteRequest()
  async create(
    @Body() dto: CreateVotingRequestBodyDto,
    @CurrentUser() user: AuthUser,
  ): Promise<IApiResponse<ApprovalRequestResponseDto>> {
    const createdBy = Number(user.sub);
    const res = await this.votingService.createRequest({
      actionType: dto.actionType,
      targetType: dto.targetType,
      targetId: dto.targetId,
      payload: dto.payload,
      createdBy: createdBy,
      requiredApprovals: dto.requiredApprovals,
      requiredRejections: dto.requiredRejections,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
    });
    this.logger.log(
      `Approval request created: id=${res.id}, createdBy=${createdBy}, target=${dto.targetType}:${dto.targetId}`,
    );
    return { data: res, message: 'Request vote was successfully created' };
  }

  /**
   * Cancels a `PENDING` voting request.
   *
   * Only the original author of the request (`createdBy`) is allowed to cancel it.
   * Extracts the authenticated user's identifier from the JWT payload via
   * `@CurrentUser()` and `extractUserId()`, then delegates cancellation to
   * `VotingService.cancelRequest()`.
   *
   * @param id - Unique numeric identifier of the voting request to cancel.
   * @param user - Authenticated token payload injected by `@CurrentUser()` from `request.user`.
   * @returns Standardized API response containing the cancelled request state (`CancelRequestResponseDto`).
   *
   * @throws {UnauthorizedException} If the request is missing a valid bearer token or user identifier.
   * @throws {ForbiddenException} If the caller is not the request author or lacks required roles/permissions.
   * @throws {NotFoundException} If no voting request exists with the given `id`.
   * @throws {ConflictException} If the request is no longer in `PENDING` status.
   *
   */
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  // @Authorize({
  //   roles: [RoleName.ADMINCONTENT],
  //   permissions: [Permission.APPROVALS_VOTE],
  //   match: 'all',
  // })
  @ApiCancelRequest()
  async cancel(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: { currentUser: IUser },
  ): Promise<IApiResponse<CancelRequestResponseDto>> {
    const res = await this.votingService.cancelRequest(id, req.currentUser.id);
    return { data: res, message: 'Request was rejected' };
  }
}
