import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

export const ApiCommonValidationError = () =>
  ApiBadRequestResponse({
    description: 'Input data did not pass validation',
    schema: {
      example: {
        statusCode: 400,
        message: ['field must not be empty'],
        error: 'Bad Request',
      },
    },
  });

export const ApiAuthError = () =>
  ApiUnauthorizedResponse({
    description: 'Missing or invalid authentication credentials',
    schema: {
      example: {
        statusCode: 401,
        message: 'Unauthorized',
        error: 'Unauthorized',
      },
    },
  });

export const ApiResourceNotFound = (resourceName = 'Resource') =>
  ApiNotFoundResponse({
    description: `${resourceName} not found`,
  });

export const ApiResourceConflict = (description = 'Resource already exists') =>
  ApiConflictResponse({
    description,
  });
