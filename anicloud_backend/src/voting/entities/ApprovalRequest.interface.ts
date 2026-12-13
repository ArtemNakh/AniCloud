import { IUser } from "../../users/entities/user.interface.js";
import { IApprovalVote } from "./ApprovalVote.interface.js";

export enum ApprovalStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum ApprovalActionType {
  UPDATE_FILM = 'UPDATE_FILM',
  DELETE_FILM = 'DELETE_FILM',
}

export interface IApprovalRequest {
  id: number;
  actionType: ApprovalActionType;
  targetType: ApprovalTargetType;
  targetId: number;
  payload: Record<string, any>;
  status: ApprovalStatus;
  requiredApprovals: number;
  createdBy: IUser;
  votes?: IApprovalVote[];
  createdAt: Date;
  updatedAt: Date;
}
export type ApprovalTargetType = 'MOVIE' | 'GENRE' | 'USER';