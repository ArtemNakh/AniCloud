import { VoteDecision } from "../../entities/ApprovalVote.interface.js";

export interface CastVoteInput {
  requestId: number;
  adminId: number;
  decision: VoteDecision;
  comment?: string;
}