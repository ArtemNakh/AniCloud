import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';

export function ApiUploadVideo() {
  return applyDecorators(
    ApiOperation({
      summary: 'Upload video (raw binary stream)',
      description:
        'Accepts a binary video stream directly in the request body without multipart/form-data ' +
        'and stores it in object storage.',
    }),
    ApiConsumes(
      'video/mp4',
      'video/webm',
      'video/ogg',
      'application/octet-stream',
    ),
    ApiHeader({
      name: 'Content-Type',
      required: true,
      description: 'Video MIME type (for example, video/mp4 or video/webm)',
      schema: { type: 'string', example: 'video/mp4' },
    }),
    ApiBody({
      description: 'Binary content of the video file',
      schema: {
        type: 'string',
        format: 'binary',
      },
    }),
    ApiOkResponse({
      description: 'Video uploaded successfully',
      schema: {
        type: 'object',
        required: ['data', 'message'],
        properties: {
          data: {
            type: 'string',
            example:
              'https://storage.googleapis.com/bucket/videos/1733050000000?...',
            description: 'Signed URL or key of the uploaded video',
          },
          message: {
            type: 'string',
            example: 'Video resource was successfully uploaded',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Invalid request or video upload error',
    }),
  );
}