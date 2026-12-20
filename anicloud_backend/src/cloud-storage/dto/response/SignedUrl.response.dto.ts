import { ApiProperty } from '@nestjs/swagger';

export class SignedUrlResponseDto {
  @ApiProperty({
    description: 'Unique object key (path) of the file in cloud storage',
    example: 'photos/1733050000000',
  })
  key!: string;

  @ApiProperty({
    description: 'Time-to-live for the signed URL in seconds',
    example: 300,
    minimum: 1,
  })
  expiresIn!: number;

  @ApiProperty({
    description: 'Time-limited signed URL for accessing the file',
    example: 'https://storage.googleapis.com/bucket/photos/1733050000000?...',
  })
  url!: string;
}