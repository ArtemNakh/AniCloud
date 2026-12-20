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
import { DeleteFileResponseDto } from '../response/DeleteFileResponse.dto.js';

export function ApiDeleteFile() {
  return applyDecorators(
    ApiOperation({
      summary: 'Delete file',
      description: 'Deletes an object by key from storage.',
    }),
    ApiQuery({
      name: 'key',
      required: true,
      description: 'Key (path) of the object in storage',
      example: 'photos/1733050000000',
    }),
    ApiExtraModels(DeleteFileResponseDto),
    ApiOkResponse({
      description: 'File deletion result',
      schema: {
        type: 'object',
        required: ['data', 'message'],
        properties: {
          data: {
            $ref: getSchemaPath(DeleteFileResponseDto),
          },
          message: {
            type: 'string',
            example: 'File deleted successfully',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Missing "key" parameter',
    }),
    ApiNotFoundResponse({
      description: 'File does not exist',
    }),
  );
}