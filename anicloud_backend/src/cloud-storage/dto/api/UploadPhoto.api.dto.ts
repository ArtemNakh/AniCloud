import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';

export function ApiUploadPhoto() {
  return applyDecorators(
    ApiOperation({
      summary: 'Upload photo (raw binary stream)',
      description:
        'Accepts a binary image stream directly in the request body without multipart/form-data ' +
        'and stores it in object storage.',
    }),
    ApiConsumes(
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/octet-stream',
    ),
    ApiHeader({
      name: 'Content-Type',
      required: true,
      description: 'Image MIME type (for example, image/jpeg or image/png)',
      schema: { type: 'string', example: 'image/jpeg' },
    }),
    ApiBody({
      description: 'Binary content of the photo',
      schema: {
        type: 'string',
        format: 'binary',
      },
    }),
    ApiOkResponse({
      description: 'File uploaded successfully',
      schema: {
        type: 'object',
        required: ['data', 'message'],
        properties: {
          data: {
            type: 'string',
            example:
              'https://storage.googleapis.com/bucket/photos/1733050000000?...',
            description: 'Signed URL or key of the uploaded file',
          },
          message: {
            type: 'string',
            example: 'Resource was successfully uploaded',
          },
        },
      },
    }),
    ApiBadRequestResponse({
      description: 'Invalid request or file upload error',
    }),
  );
}