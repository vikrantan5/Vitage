import { DataSource } from 'typeorm';
import { User } from '../entities/User';
import { Interview } from '../entities/Interview';
import { Message } from '../entities/Message';
import { SharedNote } from '../entities/SharedNote';
import { CodeRun } from '../entities/CodeRun';
import { Result } from '../entities/Result';
import { AuditLog } from '../entities/AuditLog';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_DATABASE || 'interview_platform',
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development',
  entities: [User, Interview, Message, SharedNote, CodeRun, Result, AuditLog],
  migrations: ['src/migrations/*.ts'],
  subscribers: ['src/subscribers/*.ts'],
});