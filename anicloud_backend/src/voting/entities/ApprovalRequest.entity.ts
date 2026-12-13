import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import type { ApprovalVote } from './ApprovalVote.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { ApprovalActionType,ApprovalStatus,type ApprovalTargetType, } from './ApprovalRequest.interface.js';

@Entity('approval_requests')
export class ApprovalRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'action_type', type: 'varchar', length: 50 })
  actionType: ApprovalActionType;

  @Column({ name: 'target_type', type: 'varchar', length: 32 })
  targetType: ApprovalTargetType;

  /** ID сутності, яку змінюємо (наприклад, filmId) */
  @Column({ name: 'target_id', type: 'int' })
  targetId: number;

  /** JSON із новими даними (наприклад, DTO оновлення фільму) */
  @Column({ type: 'json' })
  payload: Record<string, any>;

  @Column({
    type: 'varchar',
    length: 20,
    default: ApprovalStatus.PENDING,
  })
  status: ApprovalStatus;

  /** Скільки голосів "ЗА" потрібно для виконання дії */
  @Column({ name: 'required_approvals', type: 'int', default: 10 })
  requiredApprovals: number;

  @Column({ name: 'required_rejections', type: 'int', default: 1 })
  requiredRejections: number;

  @Column({ name: 'expires_at', type: 'datetime', nullable: true })
  expiresAt?: Date | null;

  @Column({ name: 'resolved_at', type: 'datetime', nullable: true })
  resolvedAt?: Date | null;

  /** Хто створив запит */
  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'requester_id' })
  createdBy: User;

  @OneToMany('ApprovalVote', 'request')
  votes: Relation<ApprovalVote[]>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
