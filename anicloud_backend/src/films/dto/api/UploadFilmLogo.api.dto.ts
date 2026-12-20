import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiExtraModels,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  getSchemaPath,
} from '@nestjs/swagger';
import { FilmResponseDto } from '../response/Film.response.dto.js';

export function ApiUploadFilmLogo() {
  return applyDecorators(
    ApiOperation({
      summary: 'Upload film logo',
      description:
        'Streams a raw binary image payload to cloud storage, updates the film logo reference ' +
        'in the database, and removes the previous logo file if present.',
    }),
    ApiParam({
      name: 'filmId',
      required: true,
      description: 'Unique identifier of the film',
      example: 1,
    }),
    ApiConsumes('image/jpeg', 'image/png', 'image/webp'),
    ApiHeader({
      name: 'Content-Type',
      required: true,
      description: 'Image MIME type (for example, image/jpeg or image/webp)',
      schema: { type: 'string', example: 'image/jpeg' },
    }),
    ApiBody({
      description: 'Binary image content',
      schema: {
        type: 'string',
        format: 'binary',
      },
    }),
    ApiExtraModels(FilmResponseDto),
    ApiOkResponse({
      description: 'Success',
      schema: {
        type: 'object',
        required: ['data', 'message'],
        properties: {
          data: {
            $ref: getSchemaPath(FilmResponseDto),
          },
          message: {
            type: 'string',
            example: 'Logo successfully saved',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Invalid ID or request',
    }),
    ApiNotFoundResponse({
      description: 'Film with the specified ID not found',
    }),
  );
}
