import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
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

@Controller('films')
export class FilmsController {
  constructor(private readonly filmsService: FilmsService) {}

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
