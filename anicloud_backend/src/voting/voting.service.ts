import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ApprovalVote } from './entities/ApprovalVote.entity.js';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { APPROVAL_ACTION_HANDLERS, IApprovalActionHandler } from './handlers/handler.interface.js';
import { VoteDecision } from './entities/ApprovalVote.interface.js';
import { ApprovalRequest } from './entities/ApprovalRequest.entity.js';
import { ApprovalActionType, ApprovalStatus, ApprovalTargetType } from './entities/ApprovalRequest.interface.js';

export interface CreateApprovalRequestInput {
  actionType: ApprovalActionType;
  targetType: ApprovalTargetType;
  targetId: number;
  payload: Record<string, any>;
  createdBy: number;
  requiredApprovals?: number;
  requiredRejections?: number;
  expiresAt?: Date | null;
  resolvedAt?: Date | null;
}

export interface CastVoteInput {
  requestId: number;
  adminId: number;
  decision: VoteDecision;
  comment?: string;
}

@Injectable()
export class VotingService {
  constructor(
    @InjectRepository(ApprovalRequest)
    private readonly requestRepo: Repository<ApprovalRequest>,
    private readonly dataSource: DataSource,
    @Optional()
    @Inject(APPROVAL_ACTION_HANDLERS)
    private readonly handlers: IApprovalActionHandler[] = [],
  ) {}

  async createRequest(
    input: CreateApprovalRequestInput,
  ): Promise<ApprovalRequest> {
    console.log('create request create', input);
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
    console.log('create request save', request);
    return this.requestRepo.save(request);
  }

  async findAll(filters?: {
    status?: ApprovalStatus;
    actionType?: ApprovalActionType;
  }): Promise<ApprovalRequest[]> {
    console.log(
      'findAll before ',
      filters?.status,
      '//action tope',
      filters?.actionType,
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
    });

    console.log('fundAll res:', res);
    return res;
  }

  async findOne(id: number): Promise<ApprovalRequest> {
    console.log('find one before', id);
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
      throw new NotFoundException(`Approval request #${id} not found`);
    }

    console.log('findOne after', request);
    return request;
  }

  async vote(input: CastVoteInput) {
    console.log('vote', input);
    return this.dataSource.transaction(async (manager) => {
      console.log('transaction');
      const request = await manager.findOne(ApprovalRequest, {
        where: { id: input.requestId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!request) {
        throw new NotFoundException(
          `Approval request #${input.requestId} not found`,
        );
      }

      if (request.status !== ApprovalStatus.PENDING) {
        throw new BadRequestException(`Request is already ${request.status}`);
      }

      const existingVote = await manager.findOne(ApprovalVote, {
        where: {
          request: { id: input.requestId },
          admin: { id: input.adminId },
        },
      });

      if (existingVote) {
        throw new ConflictException('You have already voted on this request');
      }

      const vote = manager.create(ApprovalVote, {
        request: { id: input.requestId },
        admin: { id: input.adminId },
        decision: input.decision,
        comment: input.comment,
      });
      console.log('vote save default');
      await manager.save(vote);

      if (input.decision === VoteDecision.REJECTED) {
        request.status = ApprovalStatus.REJECTED;

        console.log('vote save rejected');
        await manager.save(request);

        return {
          requestId: request.id,
          status: request.status,
          approvalsCount: 0,
          requiredApprovals: request.requiredApprovals,
        };
      }

      const approvalsCount = await manager.count(ApprovalVote, {
        where: {
          request: { id: input.requestId },
          decision: VoteDecision.APPROVED,
        },
      });

      if (approvalsCount >= request.requiredApprovals) {
        console.log('vote save require approvals');
        await this.executeApprovedAction(request);
        request.status = ApprovalStatus.APPROVED;
        await manager.save(request);
      }

      console.log('vote save return');
      return {
        requestId: request.id,
        status: request.status,
        approvalsCount,
        requiredApprovals: request.requiredApprovals,
      };
    });
  }

  // зробити реалізацію через handler
  async cancelRequest(requestId: number, currentUserId: number) {
    console.log(
      'cancelRequest:requestId',
      requestId,
      '///currentUser',
      currentUserId,
    );
    return this.dataSource.transaction(async (manager) => {
      const request = await manager.findOne(ApprovalRequest, {
        where: { id: requestId },
        relations: { createdBy: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!request) {
        throw new NotFoundException(`Approval request #${requestId} not found`);
      }

      if (request.createdBy?.id !== currentUserId) {
        throw new ForbiddenException(
          'Only the request author can cancel this request',
        );
      }

      if (request.status !== ApprovalStatus.PENDING) {
        throw new BadRequestException(
          `Cannot cancel request with status ${request.status}`,
        );
      }

      request.status = ApprovalStatus.REJECTED;
      await manager.save(request);

      return {
        requestId: request.id,
        status: request.status,
      };
    });
  }

  private async executeApprovedAction(request: ApprovalRequest): Promise<void> {
    console.log('execut approved', request);
    const handler = this.handlers.find((h) => h.canHandle(request.actionType));

    if (!handler) {
      throw new Error(
        `No handler registered for actionType: ${request.actionType}`,
      );
    }

    await handler.execute(request);
  }
}
