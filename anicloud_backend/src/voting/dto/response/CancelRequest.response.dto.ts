import { ApiProperty } from '@nestjs/swagger';
import { ApprovalStatus } from '../../entities/ApprovalRequest.interface.js';

export default class CancelRequestResponseDto {
  @ApiProperty({
    example: 15,
    description: 'Ідентифікатор скасованого запиту на голосування',
  })
  requestId: number;

  @ApiProperty({
    enum: ApprovalStatus,
    enumName: 'ApprovalStatus',
    example: ApprovalStatus.REJECTED,
    description: 'Оновлений статус запиту після скасування',
  })
  status: ApprovalStatus;
}