import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

export interface ApiValidationErrorOptions {
  description?: string;
  messages?: string | string[];
  statusCode?: number;
  error?: string;
}

export const ApiCommonValidationError = (
  options: ApiValidationErrorOptions = {},
) => {
  const {
    description = 'Input data did not pass validation',
    messages = ['field must not be empty'],
    statusCode = 400,
    error = 'Bad Request',
  } = options;

  return ApiBadRequestResponse({
    description,
    schema: {
      example: {
        statusCode,
        message: Array.isArray(messages) ? messages : [messages],
        error,
      },
    },
  });
};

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
    description: `Resource not found`,
    schema: {
      example: {
        statusCode: 404,
        message: `${resourceName} not found`,
        error: 'Not Found',
      },
    },
  });

export const ApiResourceConflict = (description = 'Resource already exists') =>
  ApiConflictResponse({
    description,
  });




  
export interface ApiForbiddenErrorOptions {
  description?: string;
  message?: string;
  error?: string;
}

export const ApiForbiddenError = (options: ApiForbiddenErrorOptions = {}) => {
  const {
    description = 'Insufficient permissions to access this resource',
    message = 'Forbidden resource',
    error = 'Forbidden',
  } = options;

  return ApiForbiddenResponse({
    description,
    schema: {
      example: {
        statusCode: 403,
        message,
        error,
      },
    },
  });
};
