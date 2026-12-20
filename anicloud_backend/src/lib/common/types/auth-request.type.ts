import { UnauthorizedException } from '@nestjs/common';
import { ITokenPayload } from '../../../tokens/provider/TokensProvider.interface.js';

export type AuthUser = ITokenPayload;

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export function extractUserId(user?: AuthUser): number {
  const rawId = user?.sub;
  const id = Number(rawId);

  if (rawId === undefined || rawId === null || rawId === '' || Number.isNaN(id) || id <= 0) {
    throw new UnauthorizedException('Invalid user identifier');
  }

  return id;
}