import { applyDecorators } from '@nestjs/common';
import {
  ApiBody,
  ApiCreatedResponse,
  ApiOperation,
} from '@nestjs/swagger';
import {
  ApiCommonValidationError,
  ApiResourceConflict,
} from '../../../lib/common/decorators/ApiErrors.js';
import { RegisterReqDto } from '../reqeust/Register.req.dto.js';

export function ApiRegister() {
  return applyDecorators(
    ApiOperation({
      summary: 'Register a new user',
      description:
        'Validates registration payload, checks for duplicate accounts, ' +
        'and creates a new user account with the default role.',
    }),
    ApiBody({
      type: RegisterReqDto,
      required: true,
      description:
        'Credentials and profile fields required to register an account',
    }),
    ApiCreatedResponse({
      description: 'User successfully created',
      schema: {
        type: 'object',
        required: ['message'],
        properties: {
          message: {
            type: 'string',
            example: 'User successfully created',
          },
        },
      },
    }),
    ApiCommonValidationError({
      description:
        'Invalid registration payload (email, password, or username)',
    }),
    ApiResourceConflict('User with such email or username already exists'),
  );
}
