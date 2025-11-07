import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { IsUUID, Min, Max } from 'class-validator';
import { Interview } from './Interview';

@Entity('results')
export class Result {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @IsUUID()
  interviewId: string;

  @Column({ type: 'int' })
  @Min(1)
  @Max(10)
  score: number;

  @Column({ type: 'varchar' })
  verdict: string;

  @Column({ type: 'text' })
  feedback: string;

  @Column({ type: 'json', nullable: true })
  tags: string[];

  @Column({ type: 'json', nullable: true })
  metadata: any;

  @Column({ default: false })
  isVisible: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Interview, interview => interview.results)
  @JoinColumn({ name: 'interviewId' })
  interview: Interview;
}