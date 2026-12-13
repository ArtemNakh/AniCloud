import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Param,
  ParseIntPipe,
  Post,
  Req,
} from '@nestjs/common';
import { FilmsService } from './films.service.js';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiFoundResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { Request } from 'express';
import { ApiDescriptionEndpoint } from '../lib/common/decorators/ApiDescriptionEndpoint.doc.js';
import { IApiResponse } from '../lib/common/api-response.interface.js';
import { FilmIdParam } from './dto/request/filmId.param.dto.js';
import { FilmResponseDto } from './dto/response/Film.response.dto.js';
import {
  ApprovalActionType,
  ApprovalRequest,
} from '../voting/entities/ApprovalRequest.entity.js';


@Controller('films')
export class FilmsController {
  constructor(private readonly filmsService: FilmsService) {}

  //   getListFilm(){}
  //   getFilmById(){}
  //   updateFilm(){}
  //   deleteFilm(){}

  /**
   * План дій
   * 
   * 
   * додати гуарди для автрізації та декоратори до них
   * 
   * 
   * додати таблиці для голосування
   * 
   * 
   * 
   * 
   * потім додавати функціонал
   * 
   * 
   * 1. Які саме 2 таблиці
Перша таблиця (approval_requests / запит на дію) — зберігає сам запит: що хочуть зробити (наприклад, оновити фільм), які нові дані пропонуються (payload), статус (PENDING, APPROVED, REJECTED), скільки голосів треба (requiredApprovals = 10) і посилання на сутність (filmId).

Друга таблиця (approval_votes / голоси) — зберігає хто саме з адмінів, коли і як проголосував (APPROVED чи REJECTED) по конкретному запиту. Тобто це і є таблиця тих, хто проголосував, прив'язана до запиту.

2. Чи видаляються записи після 10 голосів
Зазвичай не видаляють, а змінюють статус (PENDING → APPROVED / APPLIED) або роблять soft delete / архівування.

Чому так роблять:

Історія та аудит: якщо через місяць виникне питання, хто погодив зміну назви чи трейлера фільму, в approval_votes залишиться чіткий слід — які саме 10 адмінів схвалили і коли.

Захист від повторного виконання: якщо запит залишається в БД зі статусом APPROVED (або APPLIED), система легко перевірить, що його вже застосували, і не виконає оновлення вдруге.

Ідемпотентність та розбір інцидентів: якщо зміна виявиться помилковою, простіше відкотити її або розібратися по логах, коли все збережено.











Основна модель даних
Зазвичай використовують дві сутності (у реляційній БД типу PostgreSQL / TypeORM / Prisma):

ApprovalRequest (запит на схвалення)

id — унікальний ID запиту.

actionType — тип дії, наприклад 'UPDATE_FILM' (зручно масштабувати на інші критичні дії).

targetId — ID цільової сутності (наприклад, filmId).

payload — JSON з новими даними або diff-змінами (наприклад, { title, description, trailerLink }).

status — стан запиту: 'PENDING', 'APPROVED', 'REJECTED', 'EXPIRED' (або 'APPLIED').

requiredApprovals — необхідна кількість схвалень (наприклад, 10, або динамічно на момент створення запиту, щоб склад адмінів пізніше не зламав логіку).

createdById / createdAt / expiresAt — хто ініціював, коли створено, чи є дедлайн.

ApprovalVote (голос конкретного адміна)

id — ID голосу.

requestId — зв'язок із ApprovalRequest.

adminId — ID користувача з роллю admin.

decision — 'APPROVED' або 'REJECTED'.

comment — опціональна причина/коментар.

decidedAt — час рішення.

Унікальний індекс (requestId, adminId) — щоб один адмін не міг проголосувати двічі (або щоб міг оновити голос, якщо це дозволено правилами).
















для виконання певних дій(наприклад додати чи видалити потрібно схавлення 10 чи більше людей) це робиться через додаткові таблиці






   * 
   * 
   */

  @Post(':filmId/logo')
  @HttpCode(HttpStatus.OK)
  // @ApiDescriptionEndpoint({
  //   summary: 'Upload film logo',
  //   description:
  //     'Streams a raw binary image payload to cloud storage, updates the film logo reference in the database, and removes the previous logo file if present.',
  //   status: HttpStatus.OK,
  //   consumes: ['image/jpeg', 'image/png', 'image/webp'],
  //   headers: [
  //     {
  //       name: 'Content-Type',
  //       required: true,
  //       description:
  //         'MIME-тип зображення (наприклад, image/jpeg або image/webp)',
  //       schema: { type: 'string', example: 'image/jpeg' },
  //     },
  //   ],
  //   body: {
  //     description: 'Binary image content',
  //     schema: {
  //       type: 'string',
  //       format: 'binary',
  //     },
  //   },
  //   response: {
  //     description: 'Success',
  //     message: 'Logo was upload successfully and saved',
  //     dto: FilmResponseDto,
  //   },
  //   badResponse: { description: 'Uncorrect id or request' },
  //   notFoundMessage: 'film with such id not found',
  // })
  async uploadLogo(
    @Param() param: FilmIdParam,
    @Req() req: Request,
  ): Promise<IApiResponse<FilmResponseDto>> {
    const { filmId } = param;
    const contentType = req.headers['content-type'];
    const result = await this.filmsService.saveLogo(filmId, req, contentType);
    return { data: result, message: `Logo successfully saved` };
  }

  @Post(':filmId/trailer')
  // @ApiDescriptionEndpoint({
  //   summary: 'Upload film trailer',
  //   description:
  //     'Accepts a binary video stream, stores it in storage, updates the trailerLink of the Film entity, and deletes the previous file.',
  //   status: HttpStatus.OK,
  //   consumes: ['video/mp4', 'video/webm', 'video/ogg'],
  //   headers: [
  //     {
  //       name: 'Content-Type',
  //       required: true,
  //       description:
  //         'MIME type of the video file (for example, `video/mp4` or `video/webm`)',
  //       schema: { type: 'string', example: 'video/mp4' },
  //     },
  //   ],
  //   body: {
  //     description: 'Binary video content',
  //     schema: {
  //       type: 'string',
  //       format: 'binary',
  //     },
  //   },
  //   response: {
  //     description: 'Success',
  //     message: 'Trailer was upload successfully and saved',
  //     dto: FilmResponseDto,
  //   },
  //   badResponse: { description: 'Uncorrect id or request' },
  //   notFoundMessage: 'film with such id not found',
  // })
  async uploadTrailer(
    @Param() param: FilmIdParam,
    @Req() req: Request,
  ): Promise<IApiResponse<FilmResponseDto>> {
    const { filmId } = param;
    const contentType = req.headers['content-type'];
    const res = await this.filmsService.saveTrailer(filmId, req, contentType);
    return {
      data: res,
      message: 'Trailer was upload successfully and saved',
    };
  }

  @Get(':filmId/logo')
  // @ApiOkResponse({
  //   description: 'Binary logo image returned successfully.',
  //   content: {
  //     'image/*': {
  //       schema: {
  //         type: 'string',
  //         format: 'binary',
  //       },
  //     },
  //   },
  // })
  // @ApiBadRequestResponse({
  //   description: 'Invalid film ID parameter (must be an integer).',
  // })
  // @ApiNotFoundResponse({
  //   description: 'Film or logo asset was not found.',
  // })
  // @ApiDescriptionEndpoint({
  //   summary: 'Get link film logo',
  //   description: 'Return url on link to cloud storage',
  //   status: HttpStatus.OK,
  //   response: {
  //     description: 'success getting link',
  //     message: 'Link to photo recieved',
  //     dto: { url:string },
  //   },
  // })
  async getLogo(
    @Param() param: FilmIdParam,
  ): Promise<IApiResponse<{ url: string }>> {
    const { filmId } = param;
    const { url } = await this.filmsService.getLogoUrlById(filmId);

    return { data: { url: url }, message: 'Link to photo recieved' };
  }

  @Get(':id/trailer')
  // @ApiOperation({
  //   summary: 'Redirect to film trailer URL',
  //   description:
  //     'Generates a time-limited signed URL for the film trailer and responds with a 302 redirect.',
  // })
  // @ApiParam({
  //   name: 'id',
  //   type: Number,
  //   description: 'Numeric identifier of the film',
  //   example: 1,
  // })
  // @ApiFoundResponse({
  //   description: 'Redirected to the signed trailer URL.',
  //   headers: {
  //     Location: {
  //       description: 'Time-limited signed URL pointing to the trailer file',
  //       schema: {
  //         type: 'string',
  //         format: 'uri',
  //       },
  //     },
  //   },
  // })
  // @ApiBadRequestResponse({
  //   description: 'Invalid film ID parameter (must be an integer).',
  // })
  // @ApiNotFoundResponse({
  //   description: 'Film or trailer asset was not found.',
  // })
  async getTrailer(
    @Param() param: FilmIdParam,
  ): Promise<IApiResponse<{ url: string }>> {
    const { filmId } = param;
    const { url } = await this.filmsService.getTrailerUrlById(filmId);

    return { data: { url }, message: 'Recieved link into trailer' };
  }







  // доорбти Перевірка  запитів на голосування
  //   @Patch(':id')
  //   @HttpCode(HttpStatus.ACCEPTED)
  //   @Authorize({
  //     roles: [RoleName.ADMINCONTENT],
  //     permissions: [Permission.FILMS_UPDATE],
  //     match: 'all',
  //   })
  //   async updateFilm(
  //     @Param('id', ParseIntPipe) filmId: number,
  //     @Body() dto: UpdateFilmBodyDto,
  //     @Req() req: { currentUser: IUser },
  //   ) {
  //     const request = await this.approvalsService.createRequest({
  //       actionType: ApprovalActionType.UPDATE_FILM,
  //       targetId: filmId,
  //       payload: dto,
  //       createdById: req.currentUser.id,
  //       requiredApprovals: 10,
  //     });

  //     return {
  //       message: 'Approval request created',
  //       requestId: request.id,
  //       status: request.status,
  //       requiredApprovals: request.requiredApprovals,
  //     };
  //   }
}

// # Завантаження логотипу для фільму з id = 1
// curl -X POST 'http://localhost:5000/films/1/logo' \
//   -H 'Content-Type: image/jpeg' \
//   --data-binary '@./poster.jpg'

// # Завантаження трейлера для фільму з id = 1
// curl -X POST 'http://localhost:5000/films/1/trailer' \
//   -H 'Content-Type: video/mp4' \
//   --data-binary '@./trailer.mp4'

//   async function uploadFilmLogo(filmId: number, file: File | Blob) {
//   const response = await fetch(`http://localhost:5000/films/${filmId}/logo`, {
//     method: 'POST',
//     headers: {
//       'Content-Type': file.type || 'application/octet-stream',
//     },
//     body: file,
//   });

//   if (!response.ok) {
//     throw new Error(`Failed to upload logo: ${response.status}`);
//   }

//   return response.json();
// }

// async function uploadFilmTrailer(filmId: number, file: File | Blob) {
//   const response = await fetch(`http://localhost:5000/films/${filmId}/trailer`, {
//     method: 'POST',
//     headers: {
//       'Content-Type': file.type || 'application/octet-stream',
//     },
//     body: file,
//   });

//   if (!response.ok) {
//     throw new Error(`Failed to upload trailer: ${response.status}`);
//   }

//   return response.json();
// }
