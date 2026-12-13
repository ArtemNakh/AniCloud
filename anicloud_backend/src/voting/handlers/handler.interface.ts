import {
  ApprovalActionType,
  ApprovalRequest,
} from '../entities/ApprovalRequest.entity.js';

export const APPROVAL_ACTION_HANDLERS = Symbol('APPROVAL_ACTION_HANDLERS');

export interface IApprovalActionHandler {
  canHandle(actionType: ApprovalActionType): boolean;
  execute(request: ApprovalRequest): Promise<void>;
}
