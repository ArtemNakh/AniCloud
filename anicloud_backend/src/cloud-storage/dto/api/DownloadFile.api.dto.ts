import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiQuery,
} from '@nestjs/swagger';

export function ApiDownloadFile() {
  return applyDecorators(
    ApiOperation({
      summary: 'Download file from storage',
      description:
        'Downloads a file by key and returns it as a binary attachment ' +
        '(without the `IApiResponse` wrapper).',
    }),
    ApiQuery({
      name: 'key',
      required: true,
      description: 'Object key (path) in storage, for example photos/1733050000000',
      example: 'photos/1733050000000',
    }),
    ApiProduces('application/octet-stream'),
    ApiOkResponse({
      description: 'File downloaded successfully as an attachment',
      headers: {
        'Content-Disposition': {
          description: 'Download filename',
          schema: {
            type: 'string',
            example: 'attachment; filename="1733050000000"',
          },
        },
        'Content-Length': {
          description: 'File size in bytes',
          schema: {
            type: 'integer',
            example: 1048576,
          },
        },
      },
      content: {
        'application/octet-stream': {
          schema: {
            type: 'string',
            format: 'binary',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Missing or invalid `key` query parameter',
    }),
    ApiNotFoundResponse({
      description: 'File with the specified key was not found',
    }),
  );
}