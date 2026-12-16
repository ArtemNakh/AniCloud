// // // src/lib/common/decorators/api-standard-response.decorator.ts
// // import { applyDecorators, HttpStatus, Type } from '@nestjs/common';
// // import { ApiExtraModels, ApiOkResponse, getSchemaPath } from '@nestjs/swagger';

// // export const ApiStandardResponse = <DataDto extends Type<unknown>>(
// //   description = 'Successful response',
// //   messageExample = 'Operation completed successfully',
// //   dataDto?: DataDto,
// // ) => {
// //   console.log('before', dataDto);
// //   const hasData = Boolean(dataDto);

// //   console.log('after', hasData, ' / / ', dataDto);
// //   const decorators = [
// //     ApiOkResponse({
// //       description,
// //       schema: {
// //         type: 'object',
// //         properties: {
// //           message: {
// //             type: 'string',
// //             example: messageExample,
// //           },
// //           ...(dataDto
// //             ? {
// //                 data: {
// //                   $ref: getSchemaPath(dataDto),
// //                 },
// //               }
// //             : {}),
// //         },
// //         required: hasData ? ['message', 'data'] : ['message'],
// //       },
// //     }),
// //   ];

// //   if (dataDto) {
// //     decorators.unshift(ApiExtraModels(dataDto));
// //   }
// //   console.log('qwe', decorators);
// //   return applyDecorators(...decorators);
// // };












// import { Type, applyDecorators } from '@nestjs/common';
// import { ApiExtraModels, ApiResponse, getSchemaPath } from '@nestjs/swagger';

// export interface ApiStandardResponseOptions<TModel extends Type<any> = Type<any>> {
//   /** Опис відповіді в Swagger UI */
//   description: string;
//   /** Текст, який повертається у полі `message` */
//   message: string;
//   /** Клас DTO / моделі для поля `data` */
//   dto?: TModel;
//   /** Чи повертається `data` як масив DTO */
//   isArray?: boolean;
//   /** HTTP-статус відповіді (за замовчуванням 200) */
//   status?: number;
// }

// export const ApiStandardResponse = <TModel extends Type<any> = Type<any>>(
//   options: ApiStandardResponseOptions<TModel>,
// ) => {
//   const {
//     description,
//     message,
//     dto,
//     isArray = false,
//     status = 200,
//   } = options;

//   const dataSchema = dto
//     ? isArray
//       ? {
//           type: 'array',
//           items: { $ref: getSchemaPath(dto) },
//         }
//       : {
//           $ref: getSchemaPath(dto),
//         }
//     : undefined;

//   const properties: Record<string, any> = {
//     message: {
//       type: 'string',
//       example: message,
//       description: 'A text message describing the status or result of a request execution.',
//     },
//   };

//   if (dataSchema) {
//     properties.data = dataSchema;
//   }

//   const decorators = [
//     ApiResponse({
//       status,
//       description,
//       schema: {
//         type: 'object',
//         required: dto ? ['message', 'data'] : ['message'],
//         properties,
//       },
//     }),
//   ];

//   if (dto) {
//     decorators.unshift(ApiExtraModels(dto));
//   }

//   return applyDecorators(...decorators);
// };