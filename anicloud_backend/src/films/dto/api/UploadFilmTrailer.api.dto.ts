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

export function ApiUploadFilmTrailer() {
  return applyDecorators(
    ApiOperation({
      summary: 'Upload film trailer',
      description:
        'Accepts a binary video stream, stores it in storage, updates the trailerLink ' +
        'of the Film entity, and deletes the previous file.',
    }),
    ApiParam({
      name: 'filmId',
      required: true,
      description: 'Unique identifier of the film',
      example: 1,
    }),
    ApiConsumes('video/mp4', 'video/webm', 'video/ogg'),
    ApiHeader({
      name: 'Content-Type',
      required: true,
      description:
        'MIME type of the video file (for example, `video/mp4` or `video/webm`)',
      schema: { type: 'string', example: 'video/mp4' },
    }),
    ApiBody({
      description: 'Binary video content',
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
            example: 'Trailer was upload successfully and saved',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Uncorrect id or request',
    }),
    ApiNotFoundResponse({
      description: 'film with such id not found',
    }),
  );
}
