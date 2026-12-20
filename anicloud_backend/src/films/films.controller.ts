import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { FilmsService } from './films.service.js';

import type { Request } from 'express';
import { IApiResponse } from '../lib/common/api-response.interface.js';
import { FilmIdParam } from './dto/request/filmId.param.dto.js';
import { FilmResponseDto } from './dto/response/Film.response.dto.js';
import { ApiUploadFilmLogo } from './dto/api/UploadFilmLogo.api.dto.js';
import { ApiUploadFilmTrailer } from './dto/api/UploadFilmTrailer.api.dto.js';
import { ApiGetFilmLogo } from './dto/api/GetFilmLogo.api.dto.js';
import { ApiGetFilmTrailer } from './dto/api/GetFilmTrailer.api.dto.js';

@Controller('films')
export class FilmsController {
  private readonly logger = new Logger(FilmsController.name);

  constructor(private readonly filmsService: FilmsService) {}

  /**
   * Uploads and saves a logo image for a specific film.
   *
   * Streams the raw binary image request payload to cloud storage via
   * `FilmsService.saveLogo()`, updates the film's logo reference in the database,
   * removes the previous logo if one existed, records an audit log entry, and
   * returns the updated film wrapped in `IApiResponse`.
   *
   * @param param - Route parameters containing the target `filmId`.
   * @param req - Incoming HTTP request carrying the raw binary image stream.
   * @returns Standardized API response with the updated `FilmResponseDto` in `data` and a status `message`.
   *
   * @throws {BadRequestException} If `filmId`, `Content-Type`, or the request stream is invalid.
   * @throws {NotFoundException} If no film exists with the given `filmId`.
   * @throws {Error} If uploading or replacing the file in cloud storage fails.
   */
  @Post(':filmId/logo')
  @HttpCode(HttpStatus.OK)
  @ApiUploadFilmLogo()
  async uploadLogo(
    @Param() param: FilmIdParam,
    @Req() req: Request,
  ): Promise<IApiResponse<FilmResponseDto>> {
    const { filmId } = param;
    const contentType = req.headers['content-type'];
    const result = await this.filmsService.saveLogo(filmId, req, contentType);

    this.logger.log(
      `Film logo uploaded: filmId=${filmId}, contentType=${contentType ?? 'unknown'}`,
    );
    return { data: result, message: `Logo successfully saved` };
  }

  /**
   * Uploads and saves a trailer video for a specific film.
   *
   * Streams the raw binary video request payload to cloud storage via
   * `FilmsService.saveTrailer()`, updates the film's `trailerLink` in the database,
   * deletes the previous trailer file if present, records an audit log entry, and
   * returns the updated film wrapped in `IApiResponse`.
   *
   * @param param - Route parameters containing the target `filmId`.
   * @param req - Incoming HTTP request carrying the raw binary video stream.
   * @returns Standardized API response with the updated `FilmResponseDto` in `data` and a status `message`.
   *
   * @throws {BadRequestException} If `filmId`, `Content-Type`, or the request stream is invalid.
   * @throws {NotFoundException} If no film exists with the given `filmId`.
   * @throws {Error} If uploading or replacing the trailer in cloud storage fails.
   */
  @Post(':filmId/trailer')
  @ApiUploadFilmTrailer()
  async uploadTrailer(
    @Param() param: FilmIdParam,
    @Req() req: Request,
  ): Promise<IApiResponse<FilmResponseDto>> {
    const { filmId } = param;
    const contentType = req.headers['content-type'];
    const res = await this.filmsService.saveTrailer(filmId, req, contentType);

    this.logger.log(
      `Film trailer uploaded: filmId=${filmId}, contentType=${contentType ?? 'unknown'}`,
    );

    return {
      data: res,
      message: 'Trailer was upload successfully and saved',
    };
  }

  /**
   * Retrieves the access URL for a film's logo image.
   *
   * Resolves the logo reference via `FilmsService.getLogoUrlById()`, records a
   * debug log entry without exposing the URL, and returns the link wrapped in
   * `IApiResponse`.
   *
   * @param param - Route parameters containing the target `filmId`.
   * @returns Standardized API response with `{ url: string }` in `data` and a status `message`.
   *
   * @throws {BadRequestException} If `filmId` is not a valid integer.
   * @throws {NotFoundException} If the film or its logo asset does not exist.
   * @throws {Error} If resolving the logo URL from storage fails.
   */
  @Get(':filmId/logo')
  @ApiGetFilmLogo()
  async getLogo(
    @Param() param: FilmIdParam,
  ): Promise<IApiResponse<{ url: string }>> {
    const { filmId } = param;
    const { url } = await this.filmsService.getLogoUrlById(filmId);

    this.logger.debug(`Film logo URL retrieved: filmId=${filmId}`);

    return { data: { url: url }, message: 'Link to photo recieved' };
  }

  /**
   * Retrieves the access URL for a film's trailer video.
   *
   * Resolves the trailer reference via `FilmsService.getTrailerUrlById()`, records a
   * debug log entry without exposing the URL, and returns the link wrapped in
   * `IApiResponse`.
   *
   * @param param - Route parameters containing the target `filmId`.
   * @returns Standardized API response with `{ url: string }` in `data` and a status `message`.
   *
   * @throws {BadRequestException} If `filmId` is not a valid integer.
   * @throws {NotFoundException} If the film or its trailer asset does not exist.
   * @throws {Error} If resolving the trailer URL from storage fails.
   */
  @Get(':id/trailer')
  @ApiGetFilmTrailer()
  async getTrailer(
    @Param() param: FilmIdParam,
  ): Promise<IApiResponse<{ url: string }>> {
    const { filmId } = param;
    const { url } = await this.filmsService.getTrailerUrlById(filmId);

    this.logger.debug(`Film trailer URL retrieved: filmId=${filmId}`);
    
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
