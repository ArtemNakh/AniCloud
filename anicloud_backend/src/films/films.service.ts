import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Film } from './entities/film.entity.js';
import { Repository } from 'typeorm';
import { CloudStorageService } from '../cloud-storage/cloud-storage.service.js';
import { Readable } from 'stream';
import { setDefaultExtensions } from '../cloud-storage/extends/contentType.js';
import { FILM_MEDIA_TARGETS, FilmMediaTarget } from './film-media.constant.js';
import { FilmMediaUrlResponse } from './dto/FilmMedia.response.js';
import { randomUUID } from 'crypto';
import { FilmMediaLinkField, IFilm } from './entities/film.interface.js';
import {
  ApprovalActionType,
  ApprovalRequest,
} from '../voting/entities/ApprovalRequest.entity.js';

/**
 * Service for managing {@link Film} records and their associated media assets
 */
@Injectable()
export class FilmsService {
  /**
   * Initializes the films service.
   *
   * @param filmRepository - TypeORM repository for the {@link Film} entity.
   * @param cloudStorageService - Service responsible for uploading, deleting files, and generating signed URLs in cloud storage.
   */
  constructor(
    @InjectRepository(Film)
    private readonly filmRepository: Repository<Film>,
    private readonly cloudStorageService: CloudStorageService,
  ) {}

  /**
   * Finds a film by its ID or throws a `NotFoundException`.
   *
   * @param filmId - Unique identifier of the film.
   * @returns The matching {@link Film} entity.
   * @throws {NotFoundException} If no film with the given `filmId` exists.
   */
  private async findFilmOrThrow(filmId: number): Promise<IFilm> {
    const film = await this.filmRepository.findOneBy({ id: filmId });
    if (!film) {
      throw new NotFoundException(`Film with id ${filmId} not found`);
    }
    return film;
  }

  /**
   * Retrieves the film entity and the stored cloud object key for the given media target.
   *
   * @param filmId - Unique identifier of the film.
   * @param target - Media target configuration mapping to a field on `Film`.
   * @returns An object containing the {@link Film} entity and its stored storage `key`.
   * @throws {NotFoundException} If the film is not found or has no media key stored for the target field.
   */
  private async getFilmMediaByKey(
    filmId: number,
    target: FilmMediaTarget,
  ): Promise<{
    film: Film;
    key: NonNullable<Film[FilmMediaLinkField]>;
  }> {
    const film = await this.findFilmOrThrow(filmId);

    const key = film[target.field];
    if (!key) {
      throw new NotFoundException(`Media for this film${filmId} not found`);
    }

    return { film, key };
  }

  /**
   * Uploads a new media file for a film, updates the target field in the database,
   * and attempts to delete the previously stored file if one existed.
   *
   * Execution flow:
   * 1. Verifies that the film exists in the database.
   * 2. Generates a unique object key and applies a default file extension based on `contentType`.
   * 3. Uploads the new file to cloud storage.
   * 4. Updates the film entity field and persists the changes to the database.
   * 5. Deletes the previous media file from cloud storage if it existed and differs from the new key
   *    (deletion errors are caught and ignored so the main request is not disrupted).
   *
   * @param filmId - Unique identifier of the film.
   * @param target - Media target configuration mapping to a field on `Film`.
   * @param file - File payload as a `Buffer` or a `Readable` stream.
   * @param contentType - Optional MIME type of the file (e.g., `image/png` or `video/mp4`).
   * @returns The updated and persisted {@link Film} entity.
   * @throws {NotFoundException} If no film with the given `filmId` exists.
   */
  private async saveFilmMedia(
    filmId: number,
    target: FilmMediaTarget,
    file: Buffer | Readable,
    contentType?: string,
  ): Promise<IFilm> {
    const film = await this.findFilmOrThrow(filmId);

    const baseKey = `${Date.now()}${filmId}${randomUUID()}`;
    const key = setDefaultExtensions(baseKey, contentType);
    const previousKey = film[target.field];

    await this.cloudStorageService.uploadFile(key, file, contentType);

    film[target.field] = key;
    const savedFilm = await this.filmRepository.save(film);

    if (previousKey && previousKey !== key) {
      await this.cloudStorageService.deleteFile(previousKey).catch(() => false);
    }

    return savedFilm;
  }

  /**
   * Uploads and saves a logo image for a film.
   *
   * @param filmId - Unique identifier of the film.
   * @param file - Logo file payload as a `Buffer` or `Readable` stream.
   * @param contentType - Optional MIME type of the logo image.
   * @returns A promise resolving to the updated {@link Film} entity.
   * @throws {NotFoundException} If no film with the given `filmId` exists.
   */
  saveLogo(
    filmId: number,
    file: Buffer | Readable,
    contentType?: string,
  ): Promise<IFilm> {
    return this.saveFilmMedia(
      filmId,
      FILM_MEDIA_TARGETS.logo,
      file,
      contentType,
    );
  }

  /**
   * Uploads and saves a trailer video for a film.
   *
   * @param filmId - Unique identifier of the film.
   * @param file - Trailer file payload as a `Buffer` or `Readable` stream.
   * @param contentType - Optional MIME type of the trailer video.
   * @returns A promise resolving to the updated {@link Film} entity.
   * @throws {NotFoundException} If no film with the given `filmId` exists.
   */
  saveTrailer(
    filmId: number,
    file: Buffer | Readable,
    contentType?: string,
  ): Promise<IFilm> {
    return this.saveFilmMedia(
      filmId,
      FILM_MEDIA_TARGETS.trailer,
      file,
      contentType,
    );
  }

  /**
   * Returns a temporary signed URL to access a film's logo.
   *
   * @param filmId - Unique identifier of the film.
   * @param expiresIn - Signed URL expiration time in seconds (defaults to `3600` seconds / 1 hour).
   * @returns A {@link FilmMediaUrlResponse} containing the generated `url` and `expiresIn` duration.
   * @throws {NotFoundException} If the film is not found or has no logo stored.
   */
  async getLogoUrlById(
    filmId: number,
    expiresIn = 3600,
  ): Promise<FilmMediaUrlResponse> {
    const { key } = await this.getFilmMediaByKey(
      filmId,
      FILM_MEDIA_TARGETS.logo,
    );

    const url = await this.cloudStorageService.getSignedUrl(key, expiresIn);

    return { url, expiresIn };
  }

  /**
   * Returns a temporary signed URL to access a film's trailer.
   *
   * @param filmId - Unique identifier of the film.
   * @param expiresIn - Signed URL expiration time in seconds (defaults to `3600` seconds / 1 hour).
   * @returns A {@link FilmMediaUrlResponse} containing the generated `url` and `expiresIn` duration.
   * @throws {NotFoundException} If the film is not found or has no trailer stored.
   */
  async getTrailerUrlById(
    filmId: number,
    expiresIn = 3600,
  ): Promise<FilmMediaUrlResponse> {
    const { key } = await this.getFilmMediaByKey(
      filmId,
      FILM_MEDIA_TARGETS.trailer,
    );
    const url = await this.cloudStorageService.getSignedUrl(key, expiresIn);

    return { url, expiresIn };
  }
}
