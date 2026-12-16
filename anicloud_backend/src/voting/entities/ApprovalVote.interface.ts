import { IUser } from '../../users/entities/user.interface.js';
import { IApprovalRequest } from './ApprovalRequest.interface.js';

/**
 * Possible status of admin vote to request
 *
 */
export enum VoteDecision {
  APPROVED = 'APPROVE',
  REJECTED = 'REJECT',
}

/**
 * Interface ApprovalVote object
 */
export interface IApprovalVote {
  id: number;

  /** The approval request associated with this vote */
  request: IApprovalRequest;

  /** The administrator who cast the vote */
  admin: IUser;

  /** The decision made by the administrator (e.g., approved or rejected) */
  decision: VoteDecision;

  /** Optional comment or justification explaining the decision */
  comment?: string;
  
  createdAt: Date;
}
