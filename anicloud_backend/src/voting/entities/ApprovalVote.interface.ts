import { IUser } from "../../users/entities/user.interface.js";
import { IApprovalRequest } from "./ApprovalRequest.interface.js";

export enum VoteDecision {
  APPROVED = 'APPROVE',
  REJECTED = 'REJECT',
}

export interface IApprovalVote {
  id: number;
  request: IApprovalRequest;
  admin: IUser;
  decision: VoteDecision;
  comment?: string;
  createdAt: Date;
}
