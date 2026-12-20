import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiExtraModels,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  getSchemaPath,
} from '@nestjs/swagger';
import { FileMetadataResponseDto } from '../response/FileMetadataResponse.dto.js';

export function ApiGetFile() {
  return applyDecorators(
    ApiOperation({
      summary: 'Get file metadata',
      description:
        'Returns information about a file (size, last modified date, type, key, and URL).',
    }),
    ApiQuery({
      name: 'key',
      required: true,
      description: 'Key (path) of the object in storage',
      example: 'photos/1733050000000',
    }),
    ApiExtraModels(FileMetadataResponseDto),
    ApiOkResponse({
      description: 'File metadata',
      schema: {
        type: 'object',
        required: ['data', 'message'],
        properties: {
          data: {
            $ref: getSchemaPath(FileMetadataResponseDto),
          },
          message: {
            type: 'string',
            example: 'File metadata retrieved successfully',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Missing "key" parameter',
    }),
    ApiNotFoundResponse({
      description: 'File not found',
    }),
  );
}