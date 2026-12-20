import { ApiProperty } from '@nestjs/swagger';

export class DeleteFileResponseDto {
  @ApiProperty({
    description: 'Key (path) of the deleted object in storage',
    example: 'photos/1733050000000',
  })
  key!: string;

  @ApiProperty({
    description: 'Whether the file was successfully deleted',
    example: true,
  })
  deleted!: boolean;
}