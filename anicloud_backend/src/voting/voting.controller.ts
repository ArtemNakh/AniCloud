import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { VotingService } from './voting.service.js';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { IUser } from '../users/entities/user.interface.js';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { VoteDecision } from './entities/ApprovalVote.interface.js';
import {
  ApprovalActionType,
  ApprovalStatus,
  type ApprovalTargetType,
} from './entities/ApprovalRequest.interface.js';

// Перевірити чи коректно працюж голсувалка чиста
// доробити виконання (за payload) тобто використання оновлення
export class CastVoteDto {
  @ApiProperty({
    enum: VoteDecision,
    enumName: 'VoteDecision',
    example: VoteDecision.APPROVED,
    description: 'Рішення адміністратора щодо запиту на схвалення',
  })
  @IsEnum(VoteDecision)
  decision: VoteDecision;

  @ApiPropertyOptional({
    example: 'Дані перевірено, зміни коректні',
    maxLength: 255,
    description: 'Необовʼязковий коментар до голосу',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  comment?: string;
}

class GetVotingRequestsQueryDto {
  @IsOptional()
  @IsEnum(ApprovalStatus)
  status?: ApprovalStatus;

  @IsOptional()
  @IsEnum(ApprovalActionType)
  actionType?: ApprovalActionType;
}

export class CreateVotingRequestDto {
  @ApiProperty({
    enum: ApprovalActionType,
    example: ApprovalActionType.UPDATE_FILM,
    description: 'Тип дії, що пропонується',
  })
  @IsEnum(ApprovalActionType)
  actionType: ApprovalActionType;

  @ApiProperty({
    enum: ['MOVIE', 'GENRE', 'USER'],
    example: 'MOVIE',
    description: 'Тип цільової сутності',
  })
  @IsIn(['MOVIE', 'GENRE', 'USER'])
  targetType: ApprovalTargetType;

  @ApiProperty({
    example: 42,
    minimum: 1,
    description: 'ID цільової сутності',
  })
  @IsInt()
  @Min(1)
  targetId: number;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: { title: 'Нова назва фільму' },
    description: 'JSON-пакет із даними для виконання дії після схвалення',
  })
  @IsObject()
  payload: Record<string, any>;

  @ApiPropertyOptional({
    example: 10,
    minimum: 1,
    description: 'Кількість голосів ЗА для затвердження',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  requiredApprovals?: number;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    description: 'Кількість голосів ПРОТИ для відхилення',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  requiredRejections?: number;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-31T23:59:59.000Z',
    description: 'Дата і час завершення дії запиту в форматі ISO 8601',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string | null;
}

export class VoteResponseDto {
  @ApiProperty({
    example: 15,
    description: 'Ідентифікатор запиту на голосування',
  })
  requestId: number;

  @ApiProperty({
    enum: ApprovalStatus,
    enumName: 'ApprovalStatus',
    example: ApprovalStatus.PENDING,
    description: 'Поточний статус запиту після обробки голосу',
  })
  status: ApprovalStatus;

  @ApiProperty({
    example: 3,
    description: 'Поточна кількість голосів «ЗА» (APPROVED)',
  })
  approvalsCount: number;

  @ApiProperty({
    example: 10,
    description: 'Необхідна кількість голосів «ЗА» для виконання дії',
  })
  requiredApprovals: number;
}

@Controller('voting')
// @UseGuards(JwtAuthGuard, AccessGuard)
export class VotingController {
  constructor(private readonly votingService: VotingService) {}

  /**
   * Список запитів на голосування з опціональною фільтрацією за статусом та типом дії.
   * GET /voting?status=PENDING&actionType=UPDATE_FILM
   */
  @Get()
  // @Authorize({
  //   roles: [RoleName.ADMINCONTENT],
  //   permissions: [Permission.APPROVALS_READ],
  //   match: 'all',
  // })
  async findAll(@Query() query: GetVotingRequestsQueryDto) {
    console.log('voting find all');
    return this.votingService.findAll({
      status: query.status,
      actionType: query.actionType,
    });
  }

  /**
   * Деталі конкретного запиту на голосування разом з автором і голосами.
   * GET /voting/:id
   */
  @Get(':id')
  // @Authorize({
  //   roles: [RoleName.ADMINCONTENT],
  //   permissions: [Permission.APPROVALS_READ],
  //   match: 'all',
  // })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    console.log('vote findone ');
    return this.votingService.findOne(id);
  }

  /**
   * Подати голос ("APPROVED" або "REJECTED") за запит.
   * POST /voting/:id/vote
   */
  @Post(':id/vote')
  @HttpCode(HttpStatus.OK)
  // @Authorize({
  //   roles: [RoleName.ADMINCONTENT],
  //   permissions: [Permission.APPROVALS_VOTE],
  //   match: 'all',
  // })
  @ApiOperation({
    summary: 'Проголосувати за запит на схвалення зміни',
    description:
      'Записує голос поточного адміністратора за запит із вказаним ID у транзакції з песимістичним блокуванням. ' +
      'При досягненні необхідної кількості голосів APPROVED виконує повʼязану дію та переводить запит у статус APPROVED; ' +
      'при голосі REJECTED переводить запит у статус REJECTED.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    required: true,
    example: 15,
    description: 'Унікальний ідентифікатор запиту на голосування',
  })
  @ApiBody({
    type: CastVoteDto,
    description: 'Рішення адміністратора та необовʼязковий коментар',
  })
  @ApiOkResponse({
    type: VoteResponseDto,
    description: 'Голос успішно зараховано, повернуто актуальний стан запиту',
  })
  async vote(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CastVoteDto,
    @Req() req: { user: IUser },
  ) {
    console.log('vote vote');
    return this.votingService.vote({
      requestId: id,
      adminId: 4, //req.user.id,
      decision: dto.decision,
      comment: dto.comment,
    });
  }
  // Перевірити створення та голосування за допомогою консольних поміток

  // https://gemini.google.com/app/44f05064ae73a138?hl=uk

  // тут якщо перемотати можна знайти реалізацію хнедрелів

  @Post()
  @HttpCode(HttpStatus.CREATED)
  // @ApiBearerAuth()
  // @Authorize({
  //   roles: [RoleName.ADMINCONTENT],
  //   permissions: [Permission.APPROVALS_VOTE],
  //   match: 'all',
  // })
  @ApiOperation({
    summary: 'Створити запит на голосування',
    description:
      'Створює новий запит на зміну сутності (наприклад, оновлення або видалення фільму), який переходить у статус PENDING до завершення голосування.',
  })
  @ApiBody({ type: CreateVotingRequestDto })
  async create(
    @Body() dto: CreateVotingRequestDto,
    @Req() req: { currentUser: IUser },
  ) {
    console.log('controle', dto);
    // console.log('user', req.currentUser.id);
    const res = await this.votingService.createRequest({
      actionType: dto.actionType,
      targetType: dto.targetType,
      targetId: dto.targetId,
      payload: dto.payload,
      createdBy: 2, //req.user.id,
      requiredApprovals: dto.requiredApprovals,
      requiredRejections: dto.requiredRejections,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
    });
    return res;
  }

  /**
   * Скасувати PENDING-запит (може лише автор запиту).
   * POST /voting/:id/cancel
   */
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  // @Authorize({
  //   roles: [RoleName.ADMINCONTENT],
  //   permissions: [Permission.APPROVALS_VOTE],
  //   match: 'all',
  // })
  async cancel(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: { currentUser: IUser },
  ) {
    return this.votingService.cancelRequest(id, req.currentUser.id);
  }
}
