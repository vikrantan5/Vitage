import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { IsEmail, IsEnum, MinLength } from 'class-validator';
import { Interview } from './Interview';
import { Message } from './Message';
import { CodeRun } from './CodeRun';

export enum UserRole {
  INTERVIEWER = 'interviewer',
  INTERVIEWEE = 'interviewee',
  ADMIN = 'admin'
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @MinLength(2)
  name: string;

  @Column({ unique: true })
  @IsEmail()
  email: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.INTERVIEWEE
  })
  @IsEnum(UserRole)
  role: UserRole;

  @Column()
  passwordHash: string;

  @Column({ nullable: true })
  refreshToken: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ nullable: true })
  lastLoginAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Interview, interview => interview.interviewer)
  conductedInterviews: Interview[];

  @OneToMany(() => Interview, interview => interview.interviewee)
  participatedInterviews: Interview[];

  @OneToMany(() => Message, message => message.sender)
  messages: Message[];

  @OneToMany(() => CodeRun, codeRun => codeRun.user)
  codeRuns: CodeRun[];
}