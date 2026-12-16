import {
  ApprovalActionType,
  ApprovalTargetType,
} from '../../entities/ApprovalRequest.interface.js';

/**Input data for creation request */
export interface CreateApprovalRequestInput {
  /**Type of action for handlers */
  actionType: ApprovalActionType;

  /**Object name that changed*/
  targetType: ApprovalTargetType;

  /**object id that need change (for example filmId) */
  targetId: number;

  /**data that need change  */
  payload: Record<string, any>;

  /**User id that created this request */
  createdBy: number;

  /**Vote numbers for approvals  */
  requiredApprovals?: number;

  /**Vote numbers for rejection request */
  requiredRejections?: number;

  /**Tiime when request will stayed(null or undefined -without time)  */
  expiresAt?: Date | null;
}
