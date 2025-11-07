import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { IsUUID, IsEnum } from 'class-validator';
import { User } from './User';
import { Interview } from './Interview';

export enum ProgrammingLanguage {
  JAVASCRIPT = 'javascript',
  PYTHON = 'python',
  JAVA = 'java',
  CPP = 'cpp',
  C = 'c'
}

@Entity('code_runs')
export class CodeRun {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @IsUUID()
  interviewId: string;

  @Column()
  @IsUUID()
  userId: string;

  @Column({
    type: 'enum',
    enum: ProgrammingLanguage
  })
  @IsEnum(ProgrammingLanguage)
  language: ProgrammingLanguage;

  @Column({ type: 'text' })
  sourceCode: string;

  @Column({ type: 'text', nullable: true })
  stdin: string;

  @Column({ type: 'text', nullable: true })
  stdout: string;

  @Column({ type: 'text', nullable: true })
  stderr: string;

  @Column({ type: 'int', nullable: true })
  exitCode: number;

  @Column({ type: 'float', nullable: true })
  executionTime: number;

  @Column({ type: 'int', nullable: true })
  memoryUsage: number;

  @Column({ type: 'varchar', default: 'pending' })
  status: string;

  @Column({ type: 'json', nullable: true })
  metadata: any;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Interview, interview => interview.codeRuns)
  @JoinColumn({ name: 'interviewId' })
  interview: Interview;

  @ManyToOne(() => User, user => user.codeRuns)
  @JoinColumn({ name: 'userId' })
  user: User;
}