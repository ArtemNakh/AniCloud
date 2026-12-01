import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { CloudStorageService } from './cloud-storage.service.js';
import type { Request } from 'express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiQuery,
} from '@nestjs/swagger';
import type { Response } from 'express';

@Controller('cloud-storage')
export class CloudStorageController {
  constructor(private readonly cloudStorageService: CloudStorageService) {}

  @Get('checkphoto')
  async checkPhoto(@Query('key') key: string) {
    const result = await this.cloudStorageService.exists(key);
    return { result };
  }

  // @Get('getphoto')
  // async getFile(@Query('key') key: string) {
  //   const result = await this.cloudStorageService.getFile(key);
  //   console.log('get file res:', result);

  //   return { result };
  // }

  @Post('upload/photo')
  @ApiOperation({
    summary: 'Завантажити фото (сирий бінарний потік)',
    description:
      'Приймає бінарний потік зображення напряму у тілі запиту без multipart/form-data та зберігає його у сховищі.',
  })
  @ApiConsumes(
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/octet-stream',
  )
  @ApiHeader({
    name: 'Content-Type',
    required: true,
    description: 'MIME-тип зображення (наприклад, image/jpeg або image/png)',
    schema: { type: 'string', example: 'image/jpeg' },
  })
  @ApiBody({
    description: 'Бінарний вміст фотографії',
    schema: {
      type: 'string',
      format: 'binary',
    },
  })
  @ApiOkResponse({
    description: 'Файл успішно завантажено',
    schema: {
      type: 'string',
      example: 'https://storage.googleapis.com/bucket/photos/1733050000000?...',
    },
  })
  @ApiBadRequestResponse({
    description: 'Некоректний запит або помилка завантаження файлу',
  })
  uploadPhoto(@Req() req: Request) {
    const contentType = req.headers['content-type'];
    const key = `photos/${Date.now()}`;
    return this.cloudStorageService.uploadFile(key, req, contentType);
  }

  @Post('upload/video')
  @ApiOperation({
    summary: 'Завантажити відео (сирий бінарний потік)',
    description:
      'Приймає бінарний потік відео напряму у тілі запиту без multipart/form-data та зберігає його у сховищі.',
  })
  @ApiConsumes(
    'video/mp4',
    'video/webm',
    'video/ogg',
    'application/octet-stream',
  )
  @ApiHeader({
    name: 'Content-Type',
    required: true,
    description: 'MIME-тип відеофайлу (наприклад, video/mp4 або video/webm)',
    schema: { type: 'string', example: 'video/mp4' },
  })
  @ApiBody({
    description: 'Бінарний вміст відеофайлу',
    schema: {
      type: 'string',
      format: 'binary',
    },
  })
  @ApiOkResponse({
    description: 'Відео успішно завантажено',
    schema: {
      type: 'string',
      example: 'https://storage.googleapis.com/bucket/videos/1733050000000?...',
    },
  })
  @ApiBadRequestResponse({
    description: 'Некоректний запит або помилка завантаження відео',
  })
  uploadVideo(@Req() req: Request) {
    const contentType = req.headers['content-type'];
    const key = `videos/${Date.now()}`;
    return this.cloudStorageService.uploadFile(key, req, contentType);
  }

  @Get('signed-url')
  @ApiOperation({
    summary: 'Отримати тимчасовий Signed URL',
    description:
      'Генерує тимчасове посилання для доступу до файлу за його ключем.',
  })
  @ApiQuery({
    name: 'key',
    required: true,
    description:
      'Ключ (шлях) об’єкта у сховищі, наприклад photos/1733050000000',
    example: 'photos/1733050000000',
  })
  @ApiQuery({
    name: 'expiresIn',
    required: false,
    description: 'Час життя посилання у секундах (за замовчуванням 300)',
    example: 300,
  })
  @ApiOkResponse({
    description: 'Signed URL успішно згенеровано',
    schema: {
      type: 'object',
      properties: {
        key: { type: 'string', example: 'photos/1733050000000' },
        expiresIn: { type: 'number', example: 300 },
        url: {
          type: 'string',
          example:
            'https://storage.googleapis.com/bucket/photos/1733050000000?...',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Не передано або некоректний ключ чи expiresIn',
  })
  @ApiNotFoundResponse({ description: 'Файл за вказаним ключем не знайдено' })
  async getSignedUrl(
    @Query('key') key?: string,
    @Query('expiresIn') expiresIn?: string,
  ) {
    if (!key?.trim()) {
      throw new BadRequestException('Query parameter "key" is required');
    }

    const ttl = expiresIn ? Number(expiresIn) : 300;
    if (!Number.isFinite(ttl) || ttl <= 0) {
      throw new BadRequestException(
        'Query parameter "expiresIn" must be a positive number',
      );
    }

    const url = await this.cloudStorageService.getSignedUrl(key.trim(), ttl);
    return {
      key: key.trim(),
      expiresIn: ttl,
      url,
    };
  }

  @Get('download')
  @ApiOperation({
    summary: 'Скачати файл',
    description: 'Завантажує файл зі сховища та повертає його бінарний вміст.',
  })
  @ApiQuery({
    name: 'key',
    required: true,
    description: 'Ключ (шлях) об’єкта у сховищі',
    example: 'photos/1733050000000',
  })
  @ApiProduces('application/octet-stream')
  @ApiOkResponse({
    description: 'Бінарний вміст файлу',
    schema: {
      type: 'string',
      format: 'binary',
    },
  })
  @ApiBadRequestResponse({ description: 'Не передано параметр "key"' })
  @ApiNotFoundResponse({
    description: 'Файл не знайдено або помилка скачування',
  })
  async downloadFile(
    @Query('key') key: string | undefined,
    @Res() res: Response,
  ) {
    if (!key?.trim()) {
      throw new BadRequestException('Query parameter "key" is required');
    }

    const cleanKey = key.trim();
    const buffer = await this.cloudStorageService.downloadFile(cleanKey);
    const filename = cleanKey.split('/').pop() || 'file';

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);
    res.send(buffer);
  }

  @Delete('file')
  @ApiOperation({
    summary: 'Видалити файл',
    description: 'Видаляє об’єкт за ключем зі сховища.',
  })
  @ApiQuery({
    name: 'key',
    required: true,
    description: 'Ключ (шлях) об’єкта у сховищі',
    example: 'photos/1733050000000',
  })
  @ApiOkResponse({
    description: 'Результат видалення файлу',
    schema: {
      type: 'object',
      properties: {
        key: { type: 'string', example: 'photos/1733050000000' },
        deleted: { type: 'boolean', example: true },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Не передано параметр "key"' })
  @ApiNotFoundResponse({ description: 'Файл не існує' })
  async deleteFile(@Query('key') key?: string) {
    if (!key?.trim()) {
      throw new BadRequestException('Query parameter "key" is required');
    }

    const cleanKey = key.trim();
    const deleted = await this.cloudStorageService.deleteFile(cleanKey);
    return {
      key: cleanKey,
      deleted,
    };
  }

  @Get('metadata')
  @ApiOperation({
    summary: 'Отримати метадані файлу',
    description:
      'Повертає інформацію про файл (розмір, дату зміни, тип, ключ).',
  })
  @ApiQuery({
    name: 'key',
    required: true,
    description: 'Ключ (шлях) об’єкта у сховищі',
    example: 'photos/1733050000000',
  })
  @ApiOkResponse({
    description: 'Метадані файлу',
    schema: {
      type: 'object',
      properties: {
        key: { type: 'string', example: 'photos/1733050000000' },
        size: { type: 'number', example: 204800 },
        lastModified: { type: 'string', format: 'date-time' },
        type: { type: 'string', example: 'image/jpeg' },
        url: { type: 'string' },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Не передано параметр "key"' })
  @ApiNotFoundResponse({ description: 'Файл не знайдено' })
  async getFile(@Query('key') key?: string) {
    if (!key?.trim()) {
      throw new BadRequestException('Query parameter "key" is required');
    }

    return this.cloudStorageService.getFile(key.trim());
  }
}
