import { Module } from '@nestjs/common';
import { FilmsService } from './films.service.js';
import { FilmsController } from './films.controller.js';
import { CloudStorageModule } from '../cloud-storage/cloud-storage.module.js';
import { Film } from './entities/film.entity.js';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([Film]), CloudStorageModule],
  controllers: [FilmsController],
  providers: [FilmsService],
  exports: [FilmsService],
})
export class FilmsModule {}
