import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class FilmResponseDto {

  @ApiProperty({
    description: 'Unique identifier of the film',
    example: 1,
  })
  id: number;

  @ApiProperty({
    description: 'Title of the film',
    example: 'Inception',
  })
  title: string;

  @ApiProperty({
    description: 'Plot summary or description of the film',
    example:
      'A thief who steals corporate secrets through dream-sharing technology.',
  })
  description: string;

  @ApiPropertyOptional({
    description: 'Stored object key or reference for the film logo',
    example: '17332200000001a2b3c4d.png',
    nullable: true,
  })
  logoLink?: string;

  @ApiPropertyOptional({
    description: 'Stored object key or reference for the film trailer',
    example: '17332200000001e5f6g7h.mp4',
    nullable: true,
  })
  trailerLink?: string;

  @ApiProperty({
    description: 'Timestamp when the film record was created',
    example: '2026-12-03T10:00:00.000Z',
    type: String,
    format: 'date-time',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Timestamp when the film record was last updated',
    example: '2026-12-03T10:15:00.000Z',
    type: String,
    format: 'date-time',
  })
  updatedAt: Date;
}
