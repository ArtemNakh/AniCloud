import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';

export function ApiGetFilmLogo() {
  return applyDecorators(
    ApiOperation({
      summary: 'Get film logo link',
      description:
        'Returns a URL (or signed storage link) to access the film logo image.',
    }),
    ApiParam({
      name: 'filmId',
      required: true,
      description: 'Unique identifier of the film (must be an integer)',
      example: 1,
    }),
    ApiOkResponse({
      description: 'Success getting link',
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
                example:
                  'https://storage.googleapis.com/bucket/logos/film-1.webp?...',
                description: 'URL to access the film logo in cloud storage',
              },
            },
          },
          message: {
            type: 'string',
            example: 'Link to photo recieved',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Invalid film ID parameter (must be an integer).',
    }),
    ApiNotFoundResponse({
      description: 'Film or logo asset was not found.',
    }),
  );
}
