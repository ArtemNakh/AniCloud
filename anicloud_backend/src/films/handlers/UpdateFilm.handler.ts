import { Injectable } from '@nestjs/common';
import { FilmsService } from '../films.service.js';
import {
  ApprovalRequest,
} from '../../voting/entities/ApprovalRequest.entity.js';
import { IApprovalActionHandler } from '../../voting/handlers/handler.interface.js';
import { ApprovalActionType } from '../../voting/entities/ApprovalRequest.interface.js';

@Injectable()
export class UpdateFilmActionHandler implements IApprovalActionHandler {
  constructor(private readonly filmsService: FilmsService) {}

  canHandle(actionType: ApprovalActionType): boolean {
    console.log('can handle film update ', actionType);
    return actionType === ApprovalActionType.UPDATE_FILM;
  }

  async execute(request: ApprovalRequest): Promise<void> {
    console.log('exec film update ', request);
    // await this.filmsService.update(request.targetId, request.payload);
  }
}
