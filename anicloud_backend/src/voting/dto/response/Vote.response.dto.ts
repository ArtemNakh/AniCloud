import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ApprovalStatus } from '../../entities/ApprovalRequest.interface.js';
import { VoteDecision } from '../../entities/ApprovalVote.interface.js';
import { ApprovalRequestResponseDto } from './ApprovalRequest.response.dto.js';

export class VoteResponseDto {
  @ApiProperty({
    example: 48,
    description: 'Унікальний ідентифікатор голосу',
  })
  id: number;

  @ApiProperty({
    type: () => ApprovalRequestResponseDto,
    description: 'Запит на схвалення, до якого належить цей голос',
  })
  request: ApprovalRequestResponseDto;

  @ApiProperty({
    type: 'object',
    properties: {
      id: { type: 'number', example: 4 },
      email: { type: 'string', example: 'admin@example.com' },
    },
    required: ['id'],
    description: 'Адміністратор, який подав голос',
  })
  admin: { id: number; email?: string };

  @ApiProperty({
    enum: VoteDecision,
    enumName: 'VoteDecision',
    example: VoteDecision.APPROVED,
    description: 'Рішення адміністратора щодо запиту (APPROVE або REJECT)',
  })
  decision: VoteDecision;

  @ApiPropertyOptional({
    example: 'Дані перевірено, зауважень немає',
    nullable: true,
    description: 'Необовʼязковий коментар або обґрунтування рішення',
  })
  comment?: string;

  @ApiProperty({
    example: '2026-12-16T20:45:00.000Z',
    description: 'Дата та час створення голосу',
  })
  createdAt: Date;
}
