import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { IsUUID } from 'class-validator';
import { Interview } from './Interview';

@Entity('shared_notes')
export class SharedNote {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @IsUUID()
  interviewId: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'json', nullable: true })
  operations: any; // For CRDT operations

  @Column({ type: 'int', default: 1 })
  version: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  lastModifiedAt: Date;

  @ManyToOne(() => Interview, interview => interview.sharedNotes)
  @JoinColumn({ name: 'interviewId' })
  interview: Interview;
}