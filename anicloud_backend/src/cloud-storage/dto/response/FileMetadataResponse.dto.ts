import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class FileMetadataResponseDto {
  @ApiPropertyOptional({
    description: 'Unique identifier/path of the file in storage',
    example: 'photos/1733050000000',
  })
  key?: string;

  @ApiPropertyOptional({
    description: 'Size of the file in bytes',
    example: 204800,
  })
  size?: number;

  @ApiPropertyOptional({
    description: 'Last modification timestamp of the file',
    type: String,
    format: 'date-time',
    example: '2026-12-20T19:00:00.000Z',
  })
  lastModified?: Date;

  @ApiPropertyOptional({
    description: 'Content type of the file',
    type: String,
    nullable: true,
    example: 'storage#object',
  })
  type?: string | null;

  @ApiProperty({
    description: 'Presigned URL for cloud storage or local file path',
    example: 'https://storage.googleapis.com/bucket/photos/1733050000000?...',
  })
  url!: string;
}