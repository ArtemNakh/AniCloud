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
import { SignedUrlResponseDto } from '../response/SignedUrl.response.dto.js';

export function ApiGetSignedUrl() {
  return applyDecorators(
    ApiOperation({
      summary: 'Get temporary signed URL',
      description:
        'Generates a temporary link to access a file by its key.',
    }),
    ApiQuery({
      name: 'key',
      required: true,
      description:
        'Object key (path) in storage, for example photos/1733050000000',
      example: 'photos/1733050000000',
    }),
    ApiQuery({
      name: 'expiresIn',
      required: false,
      description: 'Link lifetime in seconds (default: 300)',
      example: 300,
    }),
    ApiExtraModels(SignedUrlResponseDto),
    ApiOkResponse({
      description: 'Signed URL generated successfully',
      schema: {
        type: 'object',
        required: ['data', 'message'],
        properties: {
          data: {
            $ref: getSchemaPath(SignedUrlResponseDto),
          },
          message: {
            type: 'string',
            example: 'Signed URL was retrieved successfully',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Missing or invalid key or expiresIn',
    }),
    ApiNotFoundResponse({
      description: 'File with the specified key was not found',
    }),
  );
}