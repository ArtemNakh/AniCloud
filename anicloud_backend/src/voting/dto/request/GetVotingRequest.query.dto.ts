import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import {
  ApprovalActionType,
  ApprovalStatus,
} from '../../entities/ApprovalRequest.interface.js';
import { Type } from 'class-transformer';

export class GetVotingRequestsQueryDto {
  @IsOptional()
  @IsEnum(ApprovalStatus)
  status?: ApprovalStatus;

  @IsOptional()
  @IsEnum(ApprovalActionType)
  actionType?: ApprovalActionType;
  
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
