import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import type {
  ApprovalRequest,
} from './ApprovalRequest.entity.js';
import type { IUser } from '../../users/entities/user.interface.js';
import { User } from '../../users/entities/user.entity.js';
import { VoteDecision } from './ApprovalVote.interface.js';

@Entity('approval_votes')
@Unique(['request', 'admin'])
export class ApprovalVote {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne('ApprovalRequest', 'votes', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request: ApprovalRequest;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'voter_id' })
  admin: IUser;

  @Column({ type: 'varchar', length: 20 })
  decision: VoteDecision;

  @Column({ type: 'varchar', length: 255, nullable: true })
  comment?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
