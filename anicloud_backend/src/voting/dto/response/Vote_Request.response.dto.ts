import { ApiProperty } from '@nestjs/swagger';
import { ApprovalRequestResponseDto } from './ApprovalRequest.response.dto.js';
import { VoteResponseDto } from './Vote.response.dto.js';

export class Vote_RequestResponseDto {
  @ApiProperty({
    type: () => ApprovalRequestResponseDto,
    description: 'Оновлений стан запиту на голосування',
  })
  request: ApprovalRequestResponseDto;

  @ApiProperty({
    type: () => VoteResponseDto,
    description: 'Дані поданого голосу адміністратора',
  })
  vote: VoteResponseDto;
}
