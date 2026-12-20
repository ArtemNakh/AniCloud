import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Logger,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { CloudStorageService } from './cloud-storage.service.js';
import type { Request } from 'express';
import type { Response } from 'express';
import { ApiCheckPhoto } from './dto/api/CheckPhoto.api.dto.js';
import { IApiResponse } from '../lib/common/api-response.interface.js';
import { ApiUploadPhoto } from './dto/api/UploadPhoto.api.dto.js';
import { ApiUploadVideo } from './dto/api/UploadVideo.api.dto.js';
import { SignedUrlResponseDto } from './dto/response/SignedUrl.response.dto.js';
import { ApiGetSignedUrl } from './dto/api/GetSignedUrl.api.dto.js';
import { ApiDownloadFile } from './dto/api/DownloadFile.api.dto.js';
import { ApiDeleteFile } from './dto/api/DeleteFile.api.dto.js';
import { DeleteFileResponseDto } from './dto/response/DeleteFileResponse.dto.js';
import { ApiGetFile } from './dto/api/GetFile.api.dto.js';
import { FileMetadataResponseDto } from './dto/response/FileMetadataResponse.dto.js';

@Controller('cloud-storage')
export class CloudStorageController {
  private readonly logger = new Logger(CloudStorageController.name);

  constructor(private readonly cloudStorageService: CloudStorageService) {}

  /**
   * Checks whether a photo exists in cloud storage by its object key.
   *
   * Delegates the existence check to `CloudStorageService.exists()` and records
   * a debug-level log entry so routine checks do not flood production logs.
   *
   * @param key - Unique storage key (path) of the photo to check.
   * @returns Standardized API response with `data: boolean` indicating whether the file exists and a status `message`.
   *
   * @throws {BadRequestException} If `key` is missing or fails query validation.
   * @throws {Error} If the underlying storage provider fails to check the object.
   */
  @Get('checkphoto')
  @ApiCheckPhoto()
  async checkPhoto(@Query('key') key: string): Promise<IApiResponse<boolean>> {
    const result = await this.cloudStorageService.exists(key);
    this.logger.debug(`Photo existence checked: key=${key}, exists=${result}`);
    return { data: result, message: 'Resource exist' };
  }

  /**
   * Uploads a photo from a raw binary request stream to cloud storage.
   *
   * Reads `Content-Type` from request headers, generates a unique storage key under
   * `photos/`, delegates stream upload to `CloudStorageService.uploadFile()`, and
   * records an audit log entry.
   *
   * @param req - Incoming HTTP request carrying the raw binary image stream.
   * @returns Standardized API response containing the uploaded resource URL/key in `data` and a status `message`.
   *
   * @throws {BadRequestException} If the request stream is invalid or upload fails.
   * @throws {Error} If the underlying storage provider rejects the upload.
   */
  @Post('upload/photo')
  @ApiUploadPhoto()
  async uploadPhoto(@Req() req: Request): Promise<IApiResponse<string>> {
    const contentType = req.headers['content-type'];
    const key = `photos/${Date.now()}`;
    const res = await this.cloudStorageService.uploadFile(
      key,
      req,
      contentType,
    );

    this.logger.log(
      `Photo uploaded: key=${key}, contentType=${contentType ?? 'unknown'}`,
    );

    return { data: res, message: 'Resource was successfully upload' };
  }

  /**
   * Uploads a video from a raw binary request stream to cloud storage.
   *
   * Reads `Content-Type` from request headers, generates a unique storage key under
   * `videos/`, delegates stream upload to `CloudStorageService.uploadFile()`, and
   * records an audit log entry without exposing signed URLs.
   *
   * @param req - Incoming HTTP request carrying the raw binary video stream.
   * @returns Standardized API response containing the uploaded video URL/key in `data` and a status `message`.
   *
   * @throws {BadRequestException} If the request stream is invalid or upload fails.
   * @throws {Error} If the underlying storage provider rejects the upload.
   */
  @Post('upload/video')
  @ApiUploadVideo()
  async uploadVideo(@Req() req: Request): Promise<IApiResponse<string>> {
    const contentType = req.headers['content-type'];
    const key = `videos/${Date.now()}`;
    const res = await this.cloudStorageService.uploadFile(
      key,
      req,
      contentType,
    );

    this.logger.log(
      `Video uploaded: key=${key}, contentType=${contentType ?? 'unknown'}`,
    );

    return { data: res, message: 'Video resource was successfully upload' };
  }

  /**
   * Generates a time-limited signed URL for accessing an object in cloud storage.
   *
   * Validates the required `key` query parameter and optional positive `expiresIn`
   * TTL (defaulting to `300` seconds), delegates URL generation to
   * `CloudStorageService.getSignedUrl()`, and records a debug log entry without
   * exposing the generated URL.
   *
   * @param key - Unique storage key (path) of the target file.
   * @param expiresIn - Optional URL lifetime in seconds as a query string (default `300`).
   * @returns Standardized API response containing `SignedUrlResponseDto` in `data` and a status `message`.
   *
   * @throws {BadRequestException} If `key` is missing/blank or `expiresIn` is not a positive finite number.
   * @throws {NotFoundException} If no object exists for the given `key`.
   * @throws {Error} If the underlying storage provider fails to generate the signed URL.
   */
  @Get('signed-url')
  @ApiGetSignedUrl()
  async getSignedUrl(
    @Query('key') key?: string,
    @Query('expiresIn') expiresIn?: string,
  ): Promise<IApiResponse<SignedUrlResponseDto>> {
    if (!key?.trim()) {
      throw new BadRequestException('Query parameter "key" is required');
    }

    const normalizedKey = key.trim();
    const ttl = expiresIn ? Number(expiresIn) : 300;

    if (!Number.isFinite(ttl) || ttl <= 0) {
      throw new BadRequestException(
        'Query parameter "expiresIn" must be a positive number',
      );
    }

    const url = await this.cloudStorageService.getSignedUrl(normalizedKey, ttl);

    this.logger.debug(
      `Signed URL generated: key=${normalizedKey}, expiresIn=${ttl}`,
    );

    return {
      data: { key: normalizedKey, expiresIn: ttl, url },
      message: 'Signed url was get',
    };
  }

  /**
   * Downloads a file from cloud storage as a binary attachment.
   *
   * Validates `key`, retrieves the raw `Buffer` via `CloudStorageService.downloadFile()`,
   * sets `Content-Disposition` and `Content-Length` headers, and streams the payload
   * directly to the Express response.
   *
   * @param key - Unique storage key (path) of the file to download.
   * @param res - Express response object used to send headers and binary content.
   * @returns Resolves once the binary response has been sent.
   *
   * @throws {BadRequestException} If `key` is missing or blank.
   * @throws {NotFoundException} If no file exists for the given `key`.
   * @throws {Error} If downloading from the storage provider fails.
   */
  @Get('download')
  @ApiDownloadFile()
  async downloadFile(
    @Query('key') key: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    if (!key?.trim()) {
      throw new BadRequestException('Query parameter "key" is required');
    }

    const cleanKey = key.trim();
    const buffer = await this.cloudStorageService.downloadFile(cleanKey);
    const filename = cleanKey.split('/').pop() || 'file';

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);
    res.send(buffer);
    this.logger.debug(
      `File downloaded: key=${cleanKey}, bytes=${buffer.length}`,
    );
  }

  /**
   * Deletes a file from cloud storage by its object key.
   *
   * Validates the `key` query parameter, delegates deletion to
   * `CloudStorageService.deleteFile()`, records an audit log entry, and returns
   * the result wrapped in `IApiResponse`.
   *
   * @param key - Unique storage key (path) of the file to delete.
   * @returns Standardized API response containing `DeleteFileResponseDto` in `data` and a status `message`.
   *
   * @throws {BadRequestException} If `key` is missing or blank.
   * @throws {NotFoundException} If no file exists for the given `key`.
   * @throws {Error} If deleting the object from the storage provider fails.
   */
  @Delete('file')
  @ApiDeleteFile()
  async deleteFile(
    @Query('key') key?: string,
  ): Promise<IApiResponse<DeleteFileResponseDto>> {
    if (!key?.trim()) {
      throw new BadRequestException('Query parameter "key" is required');
    }

    const cleanKey = key.trim();
    const deleted = await this.cloudStorageService.deleteFile(cleanKey);
    return {
      data: {
        key: cleanKey,
        deleted,
      },
      message: 'File deleted successfully',
    };
  }

  /**
   * Retrieves metadata and an access URL for a file in cloud storage.
   *
   * Validates the `key` query parameter, delegates metadata lookup to
   * `CloudStorageService.getFile()`, records a debug log entry, and returns
   * the result wrapped in `IApiResponse`.
   *
   * @param key - Unique storage key (path) of the target file.
   * @returns Standardized API response containing `FileMetadataResponseDto` in `data` and a status `message`.
   *
   * @throws {BadRequestException} If `key` is missing or blank.
   * @throws {NotFoundException} If no file exists for the given `key`.
   * @throws {Error} If retrieving metadata from the storage provider fails.
   */
  @Get('metadata')
  @ApiGetFile()
  async getFile(
    @Query('key') key?: string,
  ): Promise<IApiResponse<FileMetadataResponseDto>> {
    if (!key?.trim()) {
      throw new BadRequestException('Query parameter "key" is required');
    }
    const cleanKey = key.trim();
    const metadata = await this.cloudStorageService.getFile(cleanKey);

    this.logger.debug(`File metadata fetched: key=${cleanKey}`);

    return {
      data: metadata,
      message: 'File metadata retrieved successfully',
    };
  }
}
