import { Router } from 'express';
import { param, validationResult } from 'express-validator';
import { AppDataSource } from '../config/database';
import { Interview, InterviewStatus } from '../entities/Interview';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';

const router = Router();

// Join room with token
router.post('/:roomToken/join', [
  authenticateToken,
  param('roomToken').isUUID()
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { roomToken } = req.params;
    const user = req.user!;

    const interviewRepository = AppDataSource.getRepository(Interview);
    const interview = await interviewRepository.findOne({
      where: { roomToken },
      relations: ['interviewer', 'interviewee']
    });

    if (!interview) {
      return res.status(404).json({ error: 'Room not found' });
    }

    // Check if user is participant
    if (interview.interviewerId !== user.id && interview.intervieweeId !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Check if interview is scheduled or in progress
    if (![InterviewStatus.SCHEDULED, InterviewStatus.IN_PROGRESS].includes(interview.status)) {
      return res.status(400).json({ error: 'Interview is not available' });
    }

    // Update status to in progress if not already
    if (interview.status === InterviewStatus.SCHEDULED) {
      interview.status = InterviewStatus.IN_PROGRESS;
      interview.startedAt = new Date();
      await interviewRepository.save(interview);
    }

    res.json({
      roomId: interview.id,
      roomToken: interview.roomToken,
      interview: {
        id: interview.id,
        title: interview.title,
        instructions: interview.instructions,
        scheduledAt: interview.scheduledAt,
        durationMinutes: interview.durationMinutes,
        status: interview.status,
        startedAt: interview.startedAt,
        interviewer: {
          id: interview.interviewer.id,
          name: interview.interviewer.name,
          email: interview.interviewer.email
        },
        interviewee: {
          id: interview.interviewee.id,
          name: interview.interviewee.name,
          email: interview.interviewee.email
        }
      },
      participant: {
        id: user.id,
        name: user.name,
        role: user.role,
        isInterviewer: interview.interviewerId === user.id
      },
      webrtcConfig: {
        iceServers: [
          { urls: process.env.STUN_SERVER || 'stun:stun.l.google.com:19302' },
          ...(process.env.TURN_SERVER ? [{
            urls: process.env.TURN_SERVER,
            username: process.env.TURN_USERNAME,
            credential: process.env.TURN_CREDENTIAL
          }] : [])
        ]
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get room status
router.get('/:roomToken/status', [
  authenticateToken,
  param('roomToken').isUUID()
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { roomToken } = req.params;
    const user = req.user!;

    const interviewRepository = AppDataSource.getRepository(Interview);
    const interview = await interviewRepository.findOne({
      where: { roomToken }
    });

    if (!interview) {
      return res.status(404).json({ error: 'Room not found' });
    }

    // Check if user is participant
    if (interview.interviewerId !== user.id && interview.intervieweeId !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({
      status: interview.status,
      startedAt: interview.startedAt,
      endedAt: interview.endedAt,
      durationMinutes: interview.durationMinutes
    });
  } catch (error) {
    next(error);
  }
});

export { router as roomRoutes };