import { ApiProperty } from '@nestjs/swagger';

export class CurrentUserDto {
  @ApiProperty({ example: 42 })
  id!: number;

  @ApiProperty({ example: 'user@anicloud.app' })
  email!: string;

  @ApiProperty({ example: ['USER'], type: [String] })
  roles!: string[];
}