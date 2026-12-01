import { Injectable } from '@nestjs/common';
import { FileMetadata } from './extends/metadata.js';
import { Readable } from 'stream';
import { CSClient } from './cloud-storage-client/CSClient.js';
import type {
  ClientProvider,
  GCSConfig,
  LocalConfig,
} from './cloud-storage-client/CloudStorage.config.js';

@Injectable()
export class CloudStorageService {
  private readonly client: CSClient;

  constructor(provider: ClientProvider, config: GCSConfig | LocalConfig) {
    this.client = new CSClient(provider, config);
  }

  exists(key: string): Promise<boolean> {
    return this.client.exists(key);
  }

  uploadFile(
    key: string,
    file: Buffer | Readable,
    contentType?: string,
  ): Promise<string> | string {
    return this.client.uploadFile(key, file, contentType);
  }

  downloadFile(key: string): Promise<Buffer> {
    return this.client.downloadFile(key);
  }

  deleteFile(key: string): Promise<boolean> {
    return this.client.deleteFile(key);
  }

  getFile(key: string): Promise<FileMetadata> {
    return this.client.getFile(key);
  }

  getFilesList(maxKeys: number, prefix?: string): Promise<FileMetadata[]> {
    return this.client.getFilesList(maxKeys, prefix);
  }

  getSignedUrl(key: string, expiresIn: number): Promise<string> | string {
    return this.client.getSignedUrl(key, expiresIn);
  }
}
