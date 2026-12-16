import { ApprovalRequest } from '../entities/ApprovalRequest.entity.js';
import { ApprovalActionType } from '../entities/ApprovalRequest.interface.js';

/**
 * Unique DI token used to register and inject all approval action handlers.
 * Allows the approval service to collect all {@link IApprovalActionHandler} implementations
 * without tight coupling to specific handler classes.
 */
export const APPROVAL_ACTION_HANDLERS = Symbol('APPROVAL_ACTION_HANDLERS');

/**
 * Contract for handling a specific action executed once an approval request is approved.
 * Each action type (e.g., updating or deleting a movie) should have its own implementation.
 */
export interface IApprovalActionHandler {
  /**
   * Determines whether this handler supports the given approval action type.
   *
   * @param actionType - The action type from the approval request.
   * @returns `true` if the handler can process this action type; otherwise `false`.
   */
  canHandle(actionType: ApprovalActionType): boolean;

  /**
   * Executes the business logic associated with an approved request.
   * Invoked after the request receives the required number of approvals.
   *
   * @param request - The approved request entity containing target details and action `payload`.
   * @throws Should throw an error if execution fails so the caller can handle or roll back the state.
   */
  execute(request: ApprovalRequest): Promise<void>;
}
