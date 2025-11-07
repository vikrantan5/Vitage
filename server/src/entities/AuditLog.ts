import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { IsUUID } from 'class-validator';
import { Interview } from './Interview';

export enum AuditEventType {
  USER_JOINED = 'user_joined',
  USER_LEFT = 'user_left',
  VIDEO_STARTED = 'video_started',
  VIDEO_STOPPED = 'video_stopped',
  SCREEN_SHARE_STARTED = 'screen_share_started',
  SCREEN_SHARE_STOPPED = 'screen_share_stopped',
  CODE_EXECUTED = 'code_executed',
  TIMER_STARTED = 'timer_started',
  TIMER_PAUSED = 'timer_paused',
  INTERVIEW_ENDED = 'interview_ended'
}

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @IsUUID()
  interviewId: string;

  @Column({ nullable: true })
  @IsUUID()
  userId: string;

  @Column({
    type: 'enum',
    enum: AuditEventType
  })
  eventType: AuditEventType;

  @Column({ type: 'json', nullable: true })
  eventData: any;

  @Column({ type: 'varchar', nullable: true })
  ipAddress: string;

  @Column({ type: 'varchar', nullable: true })
  userAgent: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Interview, interview => interview.auditLogs)
  @JoinColumn({ name: 'interviewId' })
  interview: Interview;
}