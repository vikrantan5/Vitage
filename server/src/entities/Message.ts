import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { IsUUID, MinLength } from 'class-validator';
import { User } from './User';
import { Interview } from './Interview';

@Entity('messages')
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @IsUUID()
  interviewId: string;

  @Column()
  @IsUUID()
  senderId: string;

  @Column({ type: 'text' })
  @MinLength(1)
  content: string;

  @Column({ type: 'varchar', default: 'text' })
  messageType: string;

  @Column({ type: 'json', nullable: true })
  metadata: any;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Interview, interview => interview.messages)
  @JoinColumn({ name: 'interviewId' })
  interview: Interview;

  @ManyToOne(() => User, user => user.messages)
  @JoinColumn({ name: 'senderId' })
  sender: User;
}