import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  APPROVAL_TARGET_TYPES,
  ApprovalActionType,
  ApprovalStatus,
  type ApprovalTargetType,
} from '../../entities/ApprovalRequest.interface.js';

export class ApprovalRequestResponseDto {
  @ApiProperty({ example: 12 })
  id: number;

  @ApiProperty({ example: 'UPDATE_FILM' })
  actionType: ApprovalActionType;

  @ApiProperty({ enum: [...APPROVAL_TARGET_TYPES], example: 'film' })
  targetType: ApprovalTargetType;

  @ApiProperty({ example: 105 })
  targetId: number;

  @ApiProperty({ enum: ApprovalStatus, example: ApprovalStatus.PENDING })
  status: ApprovalStatus;

  @ApiProperty({ example: 2 })
  requiredApprovals: number;

  @ApiProperty({ example: 2 })
  requiredRejections: number;

  @ApiPropertyOptional({ example: '2026-12-13T14:00:00.000Z', nullable: true })
  resolvedAt?: Date | null;

  @ApiPropertyOptional({ example: '2026-12-13T14:00:00.000Z', nullable: true })
  expiresAt?: Date | null;

  @ApiProperty({
    type: 'object',
    properties: {
      id: { type: 'number', example: 2 },
    },
    required: ['id'],
    description:
      'Користувач, який створив запит на схвалення (звʼязок за колонкою requester_id)',
    example: { id: 2 },
  })
  createdBy: { id: number };

  @ApiProperty({ example: '2026-12-13T12:00:00.000Z' })
  createdAt: Date;
  @ApiProperty({ example: '2026-12-13T12:00:00.000Z' })
  updatedAt: Date;
}
