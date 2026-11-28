import { PickType } from '@nestjs/swagger';
import { TokenPayloadDto } from '../../../lib/common/DTOs/TokenPayload.dto.js';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshAuthReqDto extends PickType(TokenPayloadDto, [
  'refreshToken',
] as const) {
  @IsString()
  @IsNotEmpty()
  declare refreshToken: string;
}
