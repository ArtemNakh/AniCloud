import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  APPROVAL_TARGET_TYPES,
  ApprovalActionType,
  type ApprovalTargetType,
} from '../../entities/ApprovalRequest.interface.js';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  Min,
} from 'class-validator';

export class CreateVotingRequestBodyDto {
  @ApiProperty({
    enum: ApprovalActionType,
    example: ApprovalActionType.UPDATE_FILM,
    description: 'Тип дії, що пропонується',
  })
  @IsEnum(ApprovalActionType)
  actionType: ApprovalActionType;

  @ApiProperty({
    enum: [...APPROVAL_TARGET_TYPES],
    example: APPROVAL_TARGET_TYPES[0],
    description: 'Тип цільової сутності',
  })
  @IsIn(APPROVAL_TARGET_TYPES)
  targetType: ApprovalTargetType;

  @ApiProperty({
    example: 42,
    minimum: 1,
    description: 'ID цільової сутності',
  })
  @IsInt()
  @Min(1)
  targetId: number;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: { title: 'Нова назва фільму' },
    description: 'JSON-пакет із даними для виконання дії після схвалення',
  })
  @IsObject()
  payload: Record<string, any>;

  @ApiPropertyOptional({
    example: 10,
    minimum: 1,
    description: 'Кількість голосів ЗА для затвердження',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  requiredApprovals?: number;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    description: 'Кількість голосів ПРОТИ для відхилення',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  requiredRejections?: number;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-31T23:59:59.000Z',
    description: 'Дата і час завершення дії запиту в форматі ISO 8601',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string | null;
}
