import { Module } from '@nestjs/common';
import { VotingService } from './voting.service.js';
import { VotingController } from './voting.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApprovalRequest } from './entities/ApprovalRequest.entity.js';
import { ApprovalVote } from './entities/ApprovalVote.entity.js';
import { TokensModule } from '../tokens/tokens.module.js';
import { UsersModule } from '../users/users.module.js';
import { FilmsModule } from '../films/films.module.js';
import { UpdateFilmActionHandler } from '../films/handlers/UpdateFilm.handler.js';
import {
  APPROVAL_ACTION_HANDLERS,
  IApprovalActionHandler,
} from './handlers/handler.interface.js';


// Перевірити працездатність повну та додати ще delete handler
@Module({
  imports: [
    TypeOrmModule.forFeature([ApprovalRequest, ApprovalVote]),
    TokensModule,
    UsersModule,
    FilmsModule,
  ],
  controllers: [VotingController],
  providers: [
    VotingService,
    {
      provide: APPROVAL_ACTION_HANDLERS,
      useFactory: (
        updateFilmHandler: UpdateFilmActionHandler,
        // deleteFilmHandler: DeleteFilmActionHandler,
      ): IApprovalActionHandler[] => [
        updateFilmHandler,
        // deleteFilmHandler,
      ],
      inject: [
        UpdateFilmActionHandler,
        // DeleteFilmActionHandler,
      ],
    },
  ],
  exports: [VotingService],
})
export class VotingModule {}
