import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ApprovalVote } from './entities/ApprovalVote.entity.js';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import {
  APPROVAL_ACTION_HANDLERS,
  IApprovalActionHandler,
} from './handlers/handler.interface.js';
import { VoteDecision } from './entities/ApprovalVote.interface.js';
import { ApprovalRequest } from './entities/ApprovalRequest.entity.js';
import {
  ApprovalActionType,
  ApprovalStatus,
} from './entities/ApprovalRequest.interface.js';
import { CreateApprovalRequestInput } from './dto/services/CreateApprovalRequest.service.input.js';
import { CastVoteInput } from './dto/services/CastVoteInput.service.input.js';

@Injectable()
export class VotingService {
  private readonly logger = new Logger(VotingService.name);

  constructor(
    @InjectRepository(ApprovalRequest)
    private readonly requestRepo: Repository<ApprovalRequest>,
    private readonly dataSource: DataSource,
    @Optional()
    @Inject(APPROVAL_ACTION_HANDLERS)
    private readonly handlers: IApprovalActionHandler[] = [],
  ) {}

  /**
   * Creates a new pending approval request and persists it in the database.
   *
   * @param input - Data required to initialize the approval request (`actionType`, `targetType`, `targetId`, `payload`, `createdBy`, thresholds, and expiration).
   * @returns The newly created and persisted {@link ApprovalRequest} entity.
   */
  async createRequest(
    input: CreateApprovalRequestInput,
  ): Promise<ApprovalRequest> {
    this.logger.debug(
      {
        actionType: input.actionType,
        targetType: input.targetType,
        targetId: input.targetId,
        createdBy: input.createdBy,
      },
      'Creating approval request',
    );

    const request = this.requestRepo.create({
      actionType: input.actionType,
      targetType: input.targetType,
      targetId: input.targetId,
      payload: input.payload,
      createdBy: { id: input.createdBy },
      requiredApprovals: input.requiredApprovals,
      requiredRejections: input.requiredRejections,
      expiresAt: input.expiresAt,
      status: ApprovalStatus.PENDING,
    });

    const savedRequest = await this.requestRepo.save(request);

    this.logger.log(
      {
        requestId: savedRequest.id,
        actionType: savedRequest.actionType,
        targetType: savedRequest.targetType,
        targetId: savedRequest.targetId,
        createdBy: input.createdBy,
      },
      'Approval request created',
    );

    return savedRequest;
  }

  /**
   * Retrieves approval requests optionally filtered by status and/or action type,
   * ordered by creation date descending and including creator and vote details.
   *
   * @param filters - Optional filter criteria (`status`, `actionType`).
   * @returns List of matching {@link ApprovalRequest} records.
   */
  async findAllRequsts(filters?: {
    status?: ApprovalStatus;
    actionType?: ApprovalActionType;
    page?: number;
    limit?: number;
  }): Promise<ApprovalRequest[]> {
    const page = Math.max(1, filters?.page ?? 1);
    const limit = Math.min(100, Math.max(1, filters?.limit ?? 20));
    const skip = (page - 1) * limit;

    this.logger.debug(
      `Fetching approval requests with filters: ${JSON.stringify({
        status: filters?.status,
        actionType: filters?.actionType,
        page,
        limit,
      })}`,
    );

    const res = await this.requestRepo.find({
      where: {
        ...(filters?.status && { status: filters.status }),
        ...(filters?.actionType && { actionType: filters.actionType }),
      },
      relations: {
        createdBy: true,
        votes: {
          admin: true,
        },
      },
      order: {
        createdAt: 'DESC',
      },
      skip,
      take: limit,
    });

    this.logger.debug(`Found ${res.length} approval requests`);
    return res;
  }

  /**
   * Retrieves a single approval request by ID along with its creator and votes.
   *
   * @param id - Unique identifier of the approval request.
   * @returns The matching {@link ApprovalRequest} entity.
   * @throws {NotFoundException} If no approval request with the given ID exists.
   */
  async findOneRequestVote(id: number): Promise<ApprovalRequest> {
    this.logger.debug(`Fetching approval request #${id}`);

    const request = await this.requestRepo.findOne({
      where: { id },
      relations: {
        createdBy: true,
        votes: {
          admin: true,
        },
      },
    });

    if (!request) {
      this.logger.warn(`Approval request #${id} not found`);
      throw new NotFoundException(`Approval request #${id} not found`);
    }

    this.logger.debug(
      `Found approval request #${request.id} (status: ${request.status}, votes: ${request.votes?.length ?? 0})`,
    );

    return request;
  }

  /**
   * Casts an administrator's vote on a pending approval request inside a database transaction.
   * Locks the target request row, prevents duplicate votes, persists the vote, and
   * updates the request status (executing the approved action once the threshold is reached).
   *
   * @param input - Vote payload containing target request ID, admin ID, decision, and optional comment.
   * @returns Current voting state (`requestId`, `status`, `approvalsCount`, `requiredApprovals`).
   * @throws {NotFoundException} If the approval request does not exist.
   * @throws {BadRequestException} If the approval request is no longer in {@link ApprovalStatus.PENDING}.
   * @throws {ConflictException} If the administrator has already voted on this request.
   */
  async vote(input: CastVoteInput) {
    this.logger.debug(
      `Processing vote for approval request #${input.requestId} by admin #${input.adminId} with decision ${input.decision}`,
    );

    return this.dataSource.transaction(async (manager) => {
      const request = await this.getLockableRequest(
        manager,
        input.requestId,
        input.adminId,
      );

      await this.ensureAdminHasNotVoted(
        manager,
        input.requestId,
        input.adminId,
      );

      const vote = await this.persistVote(manager, input);

      return this.applyVotingOutcome(manager, request, vote, input.adminId);
    });
  }

  /**
   * Cancels a pending approval request if initiated by its author.
   * Locks the request row inside a transaction and marks its status as {@link ApprovalStatus.REJECTED}.
   *
   * @param requestId - Identifier of the approval request to cancel.
   * @param currentUserId - Identifier of the user attempting cancellation.
   * @returns Summary object with `requestId` and updated `status`.
   * @throws {NotFoundException} If the approval request does not exist.
   * @throws {ForbiddenException} If `currentUserId` is not the request creator.
   * @throws {BadRequestException} If the request is not in {@link ApprovalStatus.PENDING} status.
   */
  async cancelRequest(requestId: number, currentUserId: number) {
    this.logger.debug(
      `Cancelling approval request #${requestId} by user #${currentUserId}`,
    );
    return this.dataSource.transaction(async (manager) => {
      const request = await manager.findOne(ApprovalRequest, {
        where: { id: requestId },
        relations: { createdBy: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!request) {
        this.logger.warn(
          `Cancel rejected: approval request #${requestId} not found (user #${currentUserId})`,
        );
        throw new NotFoundException(`Approval request #${requestId} not found`);
      }

      if (request.createdBy?.id !== currentUserId) {
        this.logger.warn(
          `Cancel forbidden: approval request #${requestId} belongs to user #${request.createdBy?.id ?? 'unknown'}, requested by user #${currentUserId}`,
        );
        throw new ForbiddenException(
          'Only the request author can cancel this request',
        );
      }

      if (request.status !== ApprovalStatus.PENDING) {
        this.logger.warn(
          `Cancel rejected: approval request #${requestId} has status ${request.status} (user #${currentUserId})`,
        );
        throw new BadRequestException(
          `Cannot cancel request with status ${request.status}`,
        );
      }

      request.status = ApprovalStatus.REJECTED;
      await manager.save(request);
      this.logger.log(
        `Approval request #${request.id} cancelled (status: ${request.status}) by user #${currentUserId}`,
      );

      return {
        requestId: request.id,
        status: request.status,
      };
    });
  }

  /**
   * Fetches an approval request with a pessimistic write lock and verifies it can receive votes.
   *
   * @param manager - Active transaction entity manager.
   * @param requestId - Identifier of the approval request to lock and validate.
   * @param adminId - Identifier of the administrator casting the vote (used for log context).
   * @returns The locked {@link ApprovalRequest} in {@link ApprovalStatus.PENDING} status.
   * @throws {NotFoundException} If no request exists with the given ID.
   * @throws {BadRequestException} If the request status is not {@link ApprovalStatus.PENDING}.
   */
  private async getLockableRequest(
    manager: EntityManager,
    requestId: number,
    adminId: number,
  ): Promise<ApprovalRequest> {
    const request = await manager.findOne(ApprovalRequest, {
      where: { id: requestId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!request) {
      this.logger.warn(
        `Vote rejected: approval request #${requestId} not found (admin #${adminId})`,
      );
      throw new NotFoundException(`Approval request #${requestId} not found`);
    }

    if (request.status !== ApprovalStatus.PENDING) {
      this.logger.warn(
        `Vote rejected: approval request #${requestId} is already ${request.status} (admin #${adminId})`,
      );
      throw new BadRequestException(`Request is already ${request.status}`);
    }

    return request;
  }

  /**
   * Ensures the administrator has not already submitted a vote for the given approval request.
   *
   * @param manager - Active transaction entity manager.
   * @param requestId - Identifier of the target approval request.
   * @param adminId - Identifier of the administrator casting the vote.
   * @throws {ConflictException} If a vote from this administrator already exists for the request.
   */
  private async ensureAdminHasNotVoted(
    manager: EntityManager,
    requestId: number,
    adminId: number,
  ): Promise<void> {
    const existingVote = await manager.findOne(ApprovalVote, {
      where: {
        request: { id: requestId },
        admin: { id: adminId },
      },
    });

    if (existingVote) {
      this.logger.warn(
        `Duplicate vote attempt on approval request #${requestId} by admin #${adminId}`,
      );
      throw new ConflictException('You have already voted on this request');
    }
  }

  /**
   * Creates and saves a new {@link ApprovalVote} record within the current transaction.
   *
   * @param manager - Active transaction entity manager.
   * @param input - Vote data to persist.
   * @returns The saved {@link ApprovalVote} entity with its generated ID.
   */
  private async persistVote(
    manager: EntityManager,
    input: CastVoteInput,
  ): Promise<ApprovalVote> {
    const vote = manager.create(ApprovalVote, {
      request: { id: input.requestId },
      admin: { id: input.adminId },
      decision: input.decision,
      comment: input.comment,
    });

    const savedVote = await manager.save(vote);

    this.logger.log(
      `Saved vote #${savedVote.id} (${input.decision}) on approval request #${input.requestId} by admin #${input.adminId}`,
    );

    return savedVote;
  }

  /**
   * Applies the result of a persisted vote: marks the request as {@link ApprovalStatus.REJECTED}
   * immediately on {@link VoteDecision.REJECTED}, or counts approvals and executes the approved
   * action once `requiredApprovals` is reached.
   *
   * @param manager - Active transaction entity manager.
   * @param request - Locked target {@link ApprovalRequest} entity.
   * @param vote - Newly persisted {@link ApprovalVote} entity.
   * @param adminId - Identifier of the administrator who cast the vote (used for log context).
   * @returns Updated {@link ApprovalRequest} entity and the persisted {@link ApprovalVote} entity.
   */
  private async applyVotingOutcome(
    manager: EntityManager,
    request: ApprovalRequest,
    vote: ApprovalVote,
    adminId: number,
  ) {
    if (vote.decision === VoteDecision.REJECTED) {
      request.status = ApprovalStatus.REJECTED;
      await manager.save(request);

      this.logger.log(
        `Approval request #${request.id} marked as ${ApprovalStatus.REJECTED} due to vote #${vote.id} by admin #${adminId}`,
      );
    } else {
      const approvalsCount = await manager.count(ApprovalVote, {
        where: {
          request: { id: request.id },
          decision: VoteDecision.APPROVED,
        },
      });

      this.logger.debug(
        `Approval request #${request.id} has ${approvalsCount}/${request.requiredApprovals} approvals`,
      );

      if (approvalsCount >= request.requiredApprovals) {
        this.logger.log(
          `Approval threshold reached for request #${request.id} (${approvalsCount}/${request.requiredApprovals}); executing action ${request.actionType}`,
        );
        await this.executeApprovedAction(request);
        request.status = ApprovalStatus.APPROVED;
        await manager.save(request);

        this.logger.log(
          `Approval request #${request.id} approved and action ${request.actionType} executed`,
        );
      }
    }

    return {
      request,
      vote,
    };
  }

  /**
   * Resolves and runs the registered handler for an approved action type.
   *
   * @param request - Approved {@link ApprovalRequest} whose action should be executed.
   * @throws {Error} If no handler supporting `request.actionType` is registered.
   */
  private async executeApprovedAction(request: ApprovalRequest): Promise<void> {
    this.logger.debug(
      `Resolving handler for approved action ${request.actionType} on approval request #${request.id} (target: ${request.targetType}#${request.targetId})`,
    );

    const handler = this.handlers.find((h) => h.canHandle(request.actionType));

    if (!handler) {
      this.logger.error(
        `No handler registered for actionType: ${request.actionType} on approval request #${request.id}`,
      );

      throw new Error(
        `No handler registered for actionType: ${request.actionType}`,
      );
    }

    this.logger.log(
      `Executing handler ${handler.constructor?.name ?? 'UnknownHandler'} for action ${request.actionType} on approval request #${request.id}`,
    );

    await handler.execute(request);
    this.logger.log(
      `Completed execution of action ${request.actionType} on approval request #${request.id}`,
    );
  }
}
