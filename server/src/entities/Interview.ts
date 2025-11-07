import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { IsEnum, IsUUID, MinLength } from 'class-validator';
import { User } from './User';
import { Message } from './Message';
import { SharedNote } from './SharedNote';
import { CodeRun } from './CodeRun';
import { Result } from './Result';
import { AuditLog } from './AuditLog';

export enum InterviewStatus {
  SCHEDULED = 'scheduled',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

@Entity('interviews')
export class Interview {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @MinLength(3)
  title: string;

  @Column({ type: 'text', nullable: true })
  instructions: string;

  @Column()
  @IsUUID()
  interviewerId: string;

  @Column()
  @IsUUID()
  intervieweeId: string;

  @Column({ type: 'timestamp' })
  scheduledAt: Date;

  @Column({ type: 'int' })
  durationMinutes: number;

  @Column({
    type: 'enum',
    enum: InterviewStatus,
    default: InterviewStatus.SCHEDULED
  })
  @IsEnum(InterviewStatus)
  status: InterviewStatus;

  @Column({ unique: true })
  roomToken: string;

  @Column({ type: 'timestamp', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  endedAt: Date;

  @Column({ type: 'json', nullable: true })
  metadata: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => User, user => user.conductedInterviews)
  @JoinColumn({ name: 'interviewerId' })
  interviewer: User;

  @ManyToOne(() => User, user => user.participatedInterviews)
  @JoinColumn({ name: 'intervieweeId' })
  interviewee: User;

  @OneToMany(() => Message, message => message.interview)
  messages: Message[];

  @OneToMany(() => SharedNote, note => note.interview)
  sharedNotes: SharedNote[];

  @OneToMany(() => CodeRun, codeRun => codeRun.interview)
  codeRuns: CodeRun[];

  @OneToMany(() => Result, result => result.interview)
  results: Result[];

  @OneToMany(() => AuditLog, log => log.interview)
  auditLogs: AuditLog[];
}