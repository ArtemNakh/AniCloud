import { Module } from '@nestjs/common';
import { CloudStorageService } from './cloud-storage.service.js';
import { CloudStorageController } from './cloud-storage.controller.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  ClientProvider,
  GCSConfig,
  LocalConfig,
} from './cloud-storage-client/CloudStorage.config.js';

@Module({
  controllers: [CloudStorageController],
  imports: [ConfigModule],
  providers: [
    {
      provide: CloudStorageService,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): CloudStorageService => {
        const provider = configService.get<ClientProvider>(
          'STORAGE_PROVIDER',
          'local',
        );

        if (provider === 'gcloud') {
          const gcsConfig: GCSConfig = {
            projectId: configService.getOrThrow<string>('GCS_PROJECTID'),
            bucket: configService.getOrThrow<string>('GCS_BUCKET'),
            credentials: configService.getOrThrow<string>('GCS_CREDENTIALS'),
          };
          return new CloudStorageService('gcloud', gcsConfig);
        }

        const localConfig: LocalConfig = {
          basePath: configService.get<string>(
            'LOCAL_BASE_PATH',
            './uploads',
          ),
        };
        return new CloudStorageService('local', localConfig);
      },
    },
  ],
  exports: [CloudStorageService],
})
export class CloudStorageModule {}
