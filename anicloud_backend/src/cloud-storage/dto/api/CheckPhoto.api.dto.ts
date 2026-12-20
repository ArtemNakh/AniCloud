import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
} from '@nestjs/swagger';

export function ApiCheckPhoto() {
  return applyDecorators(
    ApiOperation({
      summary: 'Check if a photo exists in storage',
      description:
        'Checks whether a file with the specified storage `key` currently exists ' +
        'in the configured cloud storage provider.',
    }),
    ApiQuery({
      name: 'key',
      required: true,
      type: String,
      example: 'avatars/user-42.webp',
      description: 'Unique object key (path) of the photo in cloud storage',
    }),
    ApiOkResponse({
      description: 'Existence check completed successfully',
      schema: {
        type: 'object',
        required: ['data', 'message'],
        properties: {
          data: {
            type: 'boolean',
            example: true,
            description: 'Whether the photo exists in storage',
          },
          message: {
            type: 'string',
            example: 'Resource exist',
            description: 'Status message for the check result',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Missing or invalid `key` query parameter',
    }),
  );
}