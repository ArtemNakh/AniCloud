import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VoteDecision } from '../../entities/ApprovalVote.interface.js';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class CastVoteBodyDto {
  @ApiProperty({
    enum: VoteDecision,
    enumName: 'VoteDecision',
    example: VoteDecision.APPROVED,
    description: 'Рішення адміністратора щодо запиту на схвалення',
  })
  @IsEnum(VoteDecision)
  decision: VoteDecision;

  @ApiPropertyOptional({
    example: 'Дані перевірено, зміни коректні',
    maxLength: 255,
    description: 'Необовʼязковий коментар до голосу',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  comment?: string;
}
