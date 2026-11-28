import { PickType } from '@nestjs/swagger';
import { AuthCredentialsDto } from '../../../lib/common/DTOs/AuthCredentials.dto.js';

export class LogoutReqDto extends PickType(AuthCredentialsDto, [
  'email',
] as const) {}
