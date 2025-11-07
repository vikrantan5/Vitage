import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { Interview } from '../entities/Interview';
import { Message } from '../entities/Message';
import { SharedNote } from '../entities/SharedNote';
import { AuditLog, AuditEventType } from '../entities/AuditLog';
import { logger } from '../utils/logger';

interface AuthenticatedSocket extends Socket {
  user?: User;
  interviewId?: string;
}

export const setupSocketHandlers = (io: SocketIOServer) => {
  // Authentication middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
      const userRepository = AppDataSource.getRepository(User);
      const user = await userRepository.findOne({ where: { id: decoded.userId } });

      if (!user || !user.isActive) {
        return next(new Error('Authentication error'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    logger.info(`User connected: ${socket.user?.email}`);

    // Join interview room
    socket.on('joinRoom', async (data: { roomToken: string }) => {
      try {
        const { roomToken } = data;
        const interviewRepository = AppDataSource.getRepository(Interview);
        const auditLogRepository = AppDataSource.getRepository(AuditLog);

        const interview = await interviewRepository.findOne({
          where: { roomToken },
          relations: ['interviewer', 'interviewee']
        });

        if (!interview) {
          socket.emit('error', { message: 'Room not found' });
          return;
        }

        // Check if user is participant
        if (interview.interviewerId !== socket.user!.id && interview.intervieweeId !== socket.user!.id) {
          socket.emit('error', { message: 'Access denied' });
          return;
        }

        socket.interviewId = interview.id;
        socket.join(interview.id);

        // Log user joined
        const auditLog = auditLogRepository.create({
          interviewId: interview.id,
          userId: socket.user!.id,
          eventType: AuditEventType.USER_JOINED,
          eventData: { userEmail: socket.user!.email },
          ipAddress: socket.handshake.address
        });
        await auditLogRepository.save(auditLog);

        // Notify other participants
        socket.to(interview.id).emit('userJoined', {
          user: {
            id: socket.user!.id,
            name: socket.user!.name,
            role: socket.user!.role
          }
        });

        socket.emit('roomJoined', {
          roomId: interview.id,
          interview: {
            id: interview.id,
            title: interview.title,
            interviewer: {
              id: interview.interviewer.id,
              name: interview.interviewer.name
            },
            interviewee: {
              id: interview.interviewee.id,
              name: interview.interviewee.name
            }
          }
        });

        logger.info(`User ${socket.user!.email} joined room ${interview.id}`);
      } catch (error) {
        logger.error('Error joining room:', error);
        socket.emit('error', { message: 'Failed to join room' });
      }
    });

    // Handle chat messages
    socket.on('chatMessage', async (data: { content: string }) => {
      try {
        if (!socket.interviewId) {
          socket.emit('error', { message: 'Not in a room' });
          return;
        }

        const messageRepository = AppDataSource.getRepository(Message);
        const message = messageRepository.create({
          interviewId: socket.interviewId,
          senderId: socket.user!.id,
          content: data.content,
          messageType: 'text'
        });

        await messageRepository.save(message);

        // Broadcast to room
        io.to(socket.interviewId).emit('chatMessage', {
          id: message.id,
          content: message.content,
          sender: {
            id: socket.user!.id,
            name: socket.user!.name
          },
          createdAt: message.createdAt
        });
      } catch (error) {
        logger.error('Error sending chat message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle shared notes updates
    socket.on('sharedNoteUpdate', async (data: { content: string, operations?: any }) => {
      try {
        if (!socket.interviewId) {
          socket.emit('error', { message: 'Not in a room' });
          return;
        }

        const sharedNoteRepository = AppDataSource.getRepository(SharedNote);
        
        // Find existing note or create new one
        let note = await sharedNoteRepository.findOne({
          where: { interviewId: socket.interviewId }
        });

        if (!note) {
          note = sharedNoteRepository.create({
            interviewId: socket.interviewId,
            content: data.content,
            operations: data.operations,
            version: 1
          });
        } else {
          note.content = data.content;
          note.operations = data.operations;
          note.version += 1;
        }

        await sharedNoteRepository.save(note);

        // Broadcast to other participants
        socket.to(socket.interviewId).emit('sharedNoteUpdate', {
          content: note.content,
          operations: note.operations,
          version: note.version,
          updatedBy: socket.user!.id
        });
      } catch (error) {
        logger.error('Error updating shared note:', error);
        socket.emit('error', { message: 'Failed to update note' });
      }
    });

    // Handle WebRTC signaling
    socket.on('signal', (data: { to: string, signal: any, type: string }) => {
      socket.to(data.to).emit('signal', {
        from: socket.id,
        signal: data.signal,
        type: data.type
      });
    });

    // Handle screen sharing events
    socket.on('screenShareStart', async () => {
      try {
        if (!socket.interviewId) return;

        const auditLogRepository = AppDataSource.getRepository(AuditLog);
        const auditLog = auditLogRepository.create({
          interviewId: socket.interviewId,
          userId: socket.user!.id,
          eventType: AuditEventType.SCREEN_SHARE_STARTED,
          eventData: { userEmail: socket.user!.email }
        });
        await auditLogRepository.save(auditLog);

        socket.to(socket.interviewId).emit('screenShareStart', {
          userId: socket.user!.id,
          userName: socket.user!.name
        });
      } catch (error) {
        logger.error('Error handling screen share start:', error);
      }
    });

    socket.on('screenShareStop', async () => {
      try {
        if (!socket.interviewId) return;

        const auditLogRepository = AppDataSource.getRepository(AuditLog);
        const auditLog = auditLogRepository.create({
          interviewId: socket.interviewId,
          userId: socket.user!.id,
          eventType: AuditEventType.SCREEN_SHARE_STOPPED,
          eventData: { userEmail: socket.user!.email }
        });
        await auditLogRepository.save(auditLog);

        socket.to(socket.interviewId).emit('screenShareStop', {
          userId: socket.user!.id
        });
      } catch (error) {
        logger.error('Error handling screen share stop:', error);
      }
    });

    // Handle timer events
    socket.on('timerUpdate', (data: { action: string, timeRemaining?: number }) => {
      if (!socket.interviewId) return;
      
      socket.to(socket.interviewId).emit('timerUpdate', {
        action: data.action,
        timeRemaining: data.timeRemaining,
        updatedBy: socket.user!.id
      });
    });

    // Handle interview end
    socket.on('endInterview', async () => {
      try {
        if (!socket.interviewId) return;

        const interviewRepository = AppDataSource.getRepository(Interview);
        const auditLogRepository = AppDataSource.getRepository(AuditLog);

        const interview = await interviewRepository.findOne({
          where: { id: socket.interviewId }
        });

        if (interview && interview.interviewerId === socket.user!.id) {
          interview.status = 'completed' as any;
          interview.endedAt = new Date();
          await interviewRepository.save(interview);

          // Log interview end
          const auditLog = auditLogRepository.create({
            interviewId: socket.interviewId,
            userId: socket.user!.id,
            eventType: AuditEventType.INTERVIEW_ENDED,
            eventData: { endedBy: socket.user!.email }
          });
          await auditLogRepository.save(auditLog);

          // Notify all participants
          io.to(socket.interviewId).emit('interviewEnded', {
            endedBy: socket.user!.id,
            endedAt: interview.endedAt
          });
        }
      } catch (error) {
        logger.error('Error ending interview:', error);
      }
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      try {
        if (socket.interviewId) {
          const auditLogRepository = AppDataSource.getRepository(AuditLog);
          const auditLog = auditLogRepository.create({
            interviewId: socket.interviewId,
            userId: socket.user!.id,
            eventType: AuditEventType.USER_LEFT,
            eventData: { userEmail: socket.user!.email }
          });
          await auditLogRepository.save(auditLog);

          socket.to(socket.interviewId).emit('userLeft', {
            user: {
              id: socket.user!.id,
              name: socket.user!.name
            }
          });
        }

        logger.info(`User disconnected: ${socket.user?.email}`);
      } catch (error) {
        logger.error('Error handling disconnect:', error);
      }
    });
  });
};