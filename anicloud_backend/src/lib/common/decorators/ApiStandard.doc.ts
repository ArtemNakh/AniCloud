// src/lib/common/decorators/api-standard-response.decorator.ts
import { applyDecorators, HttpStatus, Type } from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, getSchemaPath } from '@nestjs/swagger';

export interface ApiStandardResponseOptions<DataDto extends Type<unknown>> {
  /** DTO класу для поля `data`. Якщо не передано — `data` не додається у схему */
  dataDto?: DataDto;
  /** Чи є `data` масивом елементів `DataDto[]` */
  isArray?: boolean;
  /** HTTP-статус відповіді (за замовчуванням 200 OK) */
  status?: HttpStatus | number;
  /** Опис відповіді у Swagger */
  description?: string;
  /** Приклад тексту в полі `message` */
  messageExample?: string;
}

export const ApiStandardResponse = <DataDto extends Type<unknown>>(
  description = 'Successful response',
  messageExample = 'Operation completed successfully',
  dataDto?: DataDto,
) => {
  const hasData = Boolean(dataDto);

  const decorators = [
    ApiOkResponse({
      description,
      schema: {
        type: 'object',
        properties: {
          message: {
            type: 'string',
            example: messageExample,
          },
          ...(dataDto
            ? {
                data: {
                  $ref: getSchemaPath(dataDto),
                },
              }
            : {}),
        },
        required: hasData ? ['message', 'data'] : ['message'],
      },
    }),
  ];

  if (dataDto) {
    decorators.unshift(ApiExtraModels(dataDto));
  }

  return applyDecorators(...decorators);
};
