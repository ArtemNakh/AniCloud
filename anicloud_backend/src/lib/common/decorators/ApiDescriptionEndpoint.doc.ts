import { applyDecorators, HttpCode, HttpStatus, Type } from '@nestjs/common';
import { ApiBody, ApiOperation } from '@nestjs/swagger';
import { ApiStandardResponse } from './ApiStandard.doc.js';
import {
  ApiAuthError,
  ApiCommonValidationError,
  ApiResourceConflict,
} from './ApiErrors.js';

/**
 * Options for configuring a composite Swagger/HTTP decorator on a creation endpoint.
 */
interface CreateEndpointOptions {
  /** Short title of the endpoint displayed in Swagger UI (`@ApiOperation({ summary })`). */
  summary: string;

  /** Detailed explanation of the endpoint behavior, rules, and flow (`@ApiOperation({ description })`). */
  description: string;

  /** Human-readable success message returned in the API response and documented in Swagger. */
  successMessage: string;

  /** Request body DTO class used to generate the Swagger request schema (`@ApiBody({ type })`). */
  bodyType?: Type<unknown>;

  /** Response payload DTO class passed into `@ApiStandardResponse` for typing and Swagger schema generation. */
  responseType?: Type<unknown>;

  /** Custom message for `409 Conflict` responses; when provided, attaches `@ApiConflictResponse`. */
  conflictDescription?: string;

  /** Enables `401 Unauthorized` documentation when the endpoint requires authentication. */
  requiresAuth?: boolean;
}

export function ApiDescriptionEndpoint(options: CreateEndpointOptions) {
  const decorators: Array<
    ClassDecorator | MethodDecorator | PropertyDecorator
  > = [
    HttpCode(HttpStatus.CREATED),
    ApiOperation({
      summary: options.summary,
      description: options.description,
    }),
    ApiStandardResponse(
      options.summary,
      options.successMessage,
      options.responseType,
    ),
    ApiCommonValidationError(),
  ];

  if (options.bodyType) {
    decorators.push(
      ApiBody({
        type: options.bodyType,
        description: `${options.summary} payload`,
      }),
    );
  }

  if (options.conflictDescription) {
    decorators.push(ApiResourceConflict(options.conflictDescription));
  }

  if (options.requiresAuth) {
    decorators.push(ApiAuthError());
  }

  return applyDecorators(...decorators);
}
