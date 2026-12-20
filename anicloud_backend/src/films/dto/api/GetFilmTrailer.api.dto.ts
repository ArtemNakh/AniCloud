import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';

export function ApiGetFilmTrailer() {
  return applyDecorators(
    ApiOperation({
      summary: 'Get film trailer link',
      description:
        'Returns a URL (or time-limited signed storage link) to access the film trailer video.',
    }),
    ApiParam({
      name: 'id',
      required: true,
      type: Number,
      description: 'Numeric identifier of the film (must be an integer)',
      example: 1,
    }),
    ApiOkResponse({
      description: 'Trailer URL retrieved successfully.',
      schema: {
        type: 'object',
        required: ['data', 'message'],
        properties: {
          data: {
            type: 'object',
            required: ['url'],
            properties: {
              url: {
                type: 'string',
                format: 'uri',
                example:
                  'https://storage.googleapis.com/bucket/trailers/film-1.mp4?...',
                description: 'URL pointing to the film trailer file',
              },
            },
          },
          message: {
            type: 'string',
            example: 'Recieved link into trailer',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Invalid film ID parameter (must be an integer).',
    }),
    ApiNotFoundResponse({
      description: 'Film or trailer asset was not found.',
    }),
  );
}