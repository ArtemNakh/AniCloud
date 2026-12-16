// import { applyDecorators, HttpCode, HttpStatus, Type } from '@nestjs/common';
// import {
//   ApiBody,
//   ApiBodyOptions,
//   ApiConsumes,
//   ApiHeader,
//   ApiHeaderOptions,
//   ApiOperation,
// } from '@nestjs/swagger';
// import {
//   ApiAuthError,
//   ApiCommonValidationError,
//   ApiResourceConflict,
//   ApiResourceNotFound,
//   ApiValidationErrorOptions,
// } from './ApiErrors.js';
// import {
//   ApiStandardResponse,
//   ApiStandardResponseOptions,
// } from './ApiStandardResponse.doc.js';

// export type EndpointHeaderOption =
//   | ApiHeaderOptions
//   | {
//       name: string;
//       description?: string;
//       required?: boolean;
//       example?: string | number | boolean;
//       schema?: ApiHeaderOptions['schema'];
//     };

// /**
//  * Options for configuring a composite Swagger/HTTP decorator on a creation endpoint.
//  */
// interface CreateEndpointOptions {
//   /** Short title of the endpoint displayed in Swagger UI (`@ApiOperation({ summary })`). */
//   summary: string;

//   /** Detailed explanation of the endpoint behavior, rules, and flow (`@ApiOperation({ description })`). */
//   description: string;

//   /** HTTP status code for the endpoint and Swagger response (`@HttpCode` and `@ApiStandardResponse`). */
//   status: HttpStatus | number;

//   /** Request body DTO class used to generate the Swagger request schema (`@ApiBody({ type })`). */
//   bodyType?: Type<unknown>;

//   /** Custom Swagger body configuration (for example, raw binary payload or multipart schema). */
//   body?: ApiBodyOptions;

//   /** Supported request MIME types for Swagger (`@ApiConsumes(...consumes)`). */
//   consumes?: string[];

//   /** Custom request headers documented in Swagger (`@ApiHeader`). */
//   headers?: EndpointHeaderOption | EndpointHeaderOption[];

//   /** Configuration block for the `201 Created` response schema and message. */
//   response?: Omit<ApiStandardResponseOptions<any>, 'status'>;

//   badResponse?: ApiValidationErrorOptions | ApiValidationErrorOptions[];

//   /** Custom message for `409 Conflict` responses; when provided, attaches `@ApiConflictResponse`. */
//   conflictDescription?: string;

//   /** Enables `401 Unauthorized` documentation when the endpoint requires authentication. */
//   requiresAuth?: boolean;

//   /** Custom message for `404 Not Found` responses; when provided, attaches `@ApiNotFoundResponse`. */
//   notFoundMessage?: string;
// }

// export function ApiDescriptionEndpoint(options: CreateEndpointOptions) {
//   const decorators: Array<
//     ClassDecorator | MethodDecorator | PropertyDecorator
//   > = [
//     HttpCode(options.status),
//     ApiOperation({
//       summary: options.summary,
//       description: options.description,
//     }),
//     ApiStandardResponse({
//       status: options.status,
//       description:
//         options.response?.description ?? 'Resource created successfully',
//       message: options.response?.message ?? 'Created successfully',
//       dto: options.response?.dto,
//       isArray: options.response?.isArray ?? false,
//     }),
//   ];

//   if (options.badResponse) {
//     const badResponses = Array.isArray(options.badResponse)
//       ? options.badResponse
//       : [options.badResponse];

//     decorators.push(
//       ...badResponses.map((item) => ApiCommonValidationError(item)),
//     );
//   }
//   if (options.consumes?.length) {
//     decorators.push(ApiConsumes(...options.consumes));
//   }

//   if (options.headers) {
//     const headerList = Array.isArray(options.headers)
//       ? options.headers
//       : [options.headers];

//     for (const header of headerList) {
//       const existingSchema = 'schema' in header ? header.schema : undefined;
//       const hasExampleProp =
//         'example' in header && header.example !== undefined;

//       const headerOptions: ApiHeaderOptions = {
//         required: false,
//         ...header,
//         schema:
//           existingSchema ??
//           (hasExampleProp
//             ? {
//                 type:
//                   typeof header.example === 'number'
//                     ? 'number'
//                     : typeof header.example === 'boolean'
//                       ? 'boolean'
//                       : 'string',
//                 example: header.example,
//               }
//             : undefined),
//       };

//       decorators.push(ApiHeader(headerOptions));
//     }
//   }

//   if (options.bodyType) {
//     decorators.push(
//       ApiBody({
//         type: options.bodyType,
//         description: `${options.summary} payload`,
//       }),
//     );
//   }

//   if (options.notFoundMessage) {
//     decorators.push(ApiResourceNotFound(options.notFoundMessage));
//   }

//   if (options.body) {
//     decorators.push(ApiBody(options.body));
//   } else if (options.bodyType) {
//     decorators.push(
//       ApiBody({
//         type: options.bodyType,
//         description: `${options.summary} payload`,
//       }),
//     );
//   }

//   if (options.conflictDescription) {
//     decorators.push(ApiResourceConflict(options.conflictDescription));
//   }

//   if (options.requiresAuth) {
//     decorators.push(ApiAuthError());
//   }

//   return applyDecorators(...decorators);
// }
