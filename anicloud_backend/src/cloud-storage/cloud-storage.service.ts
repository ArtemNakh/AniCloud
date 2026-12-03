import { Injectable } from '@nestjs/common';
import { FileMetadata } from './extends/metadata.js';
import { Readable } from 'stream';
import { CSClient } from './cloud-storage-client/CSClient.js';
import type {
  ClientProvider,
  GCSConfig,
  LocalConfig,
} from './cloud-storage-client/CloudStorage.config.js';

/**
 * Provider-agnostic cloud storage service for NestJS that delegates
 * object operations to an underlying {@link CSClient} instance (local filesystem
 * or Google Cloud Storage).
 */
@Injectable()
export class CloudStorageService {
  private readonly client: CSClient;

  /**
   * Initializes a new storage client for the selected provider and configuration.
   *
   * @param provider - Storage backend provider identifier (e.g., local or GCS).
   * @param config - Configuration options matching the chosen storage provider.
   */
  constructor(provider: ClientProvider, config: GCSConfig | LocalConfig) {
    this.client = new CSClient(provider, config);
  }

  /**
   * Checks whether an object with the given key exists in the storage backend.
   *
   * @param key - Relative object key or path within the storage backend.
   * @returns `true` if the object exists, `false` otherwise.
   */
  exists(key: string): Promise<boolean> {
    return this.client.exists(key);
  }

  /**
   * Uploads a file buffer or readable stream under the specified storage key.
   *
   * @param key - Destination object key or relative path in storage.
   * @param file - File payload provided as a {@link Buffer} or {@link Readable} stream.
   * @param contentType - Optional MIME type of the uploaded file.
   * @returns Stored object key or provider-specific upload result string.
   */
  uploadFile(
    key: string,
    file: Buffer | Readable,
    contentType?: string,
  ): Promise<string> | string {
    return this.client.uploadFile(key, file, contentType);
  }

  /**
   * Downloads an object from storage and returns its contents as a buffer.
   *
   * @param key - Object key or relative path to download.
   * @returns File contents as a {@link Buffer}.
   */
  downloadFile(key: string): Promise<Buffer> {
    return this.client.downloadFile(key);
  }

  /**
   * Deletes an object from storage by its key.
   *
   * @param key - Object key or relative path to remove.
   * @returns `true` if the object was deleted, `false` otherwise.
   */
  deleteFile(key: string): Promise<boolean> {
    return this.client.deleteFile(key);
  }

  /**
   * Retrieves metadata (such as size, MIME type, and modification info) for a stored object.
   *
   * @param key - Object key or relative path to inspect.
   * @returns Object metadata wrapped in {@link FileMetadata}.
   */
  getFile(key: string): Promise<FileMetadata> {
    return this.client.getFile(key);
  }

  /**
   * Lists stored objects up to a maximum count, optionally filtered by key prefix.
   *
   * @param maxKeys - Maximum number of file entries to return.
   * @param prefix - Optional key prefix used to filter matching objects.
   * @returns Array of {@link FileMetadata} entries matching the query.
   */
  getFilesList(maxKeys: number, prefix?: string): Promise<FileMetadata[]> {
    return this.client.getFilesList(maxKeys, prefix);
  }

  /**
   * Generates a time-limited signed URL or access path for reading a stored object.
   *
   * @param key - Object key or relative path to grant access to.
   * @param expiresIn - Expiration lifetime of the generated URL in seconds.
   * @returns Signed URL or resolved access string.
   */
  getSignedUrl(key: string, expiresIn: number): Promise<string> | string {
    return this.client.getSignedUrl(key, expiresIn);
  }
}
