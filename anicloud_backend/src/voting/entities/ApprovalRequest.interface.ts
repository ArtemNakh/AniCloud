import { IUser } from '../../users/entities/user.interface.js';
import { IApprovalVote } from './ApprovalVote.interface.js';

/**
 * Lifecycle status of an approval request.
 */
export enum ApprovalStatus {
  /** The request has been created and is awaiting administrator votes */
  PENDING = 'PENDING',
  /** The request has received the required number of approvals */
  APPROVED = 'APPROVED',
  /** The request has been rejected */
  REJECTED = 'REJECTED',
}

/**
 * Type of action to be executed once the request is approved.
 */
export enum ApprovalActionType {
  /** Update movie details */
  UPDATE_FILM = 'UPDATE_FILM',
  /** Delete a movie */
  DELETE_FILM = 'DELETE_FILM',
}

/**
 * Type of the target entity the action applies to.
 */ export const APPROVAL_TARGET_TYPES = ['film', 'GENRE', 'USER'] as const;
export type ApprovalTargetType = (typeof APPROVAL_TARGET_TYPES)[number];
/**
 * Represents a request for approval to perform a specific action on a system entity.
 */
export interface IApprovalRequest {
  /** Unique identifier of the approval request */
  id: number;

  /** Type of the proposed action (e.g., updating or deleting a movie) */
  actionType: ApprovalActionType;

  /** Type of the target entity affected by the action */
  targetType: ApprovalTargetType;

  /** Identifier of the target entity */
  targetId: number;

  /** Data/parameters required to execute the action (e.g., updated fields or deletion reason) */
  payload: Record<string, any>;

  /** Current status of the approval request */
  status: ApprovalStatus;

  /** Minimum number of "APPROVED" votes required to approve the request */
  requiredApprovals: number;

  /** User who initiated the approval request */
  createdBy: IUser;

  /** List of administrator votes cast for this request (may be omitted if relations are not loaded) */
  votes?: IApprovalVote[];

  /** Timestamp when the approval request was created */
  createdAt: Date;

  /** Timestamp when the approval request was last updated */
  updatedAt: Date;
}
