import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';
import { AuthCredentialsDto } from '../../../lib/common/DTOs/AuthCredentials.dto.js';

export class RegisterReqDto extends AuthCredentialsDto {
  @ApiProperty({
    description: 'Username of the user',
    example: 'john_doe',
    minLength: 1,
    type: String,
  })
  @IsString({ message: 'Username must be a string' })
  @IsNotEmpty({ message: 'Username should not be empty' })
  username: string;
}
