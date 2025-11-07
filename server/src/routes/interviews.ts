import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import { AppDataSource } from '../config/database';
import { Interview, InterviewStatus } from '../entities/Interview';
import { User, UserRole } from '../entities/User';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { sendInterviewInvite, sendInterviewUpdate } from '../services/emailService';
import { logger } from '../utils/logger';

const router = Router();

// Create interview (Interviewer only)
router.post('/', [
  authenticateToken,
  requireRole([UserRole.INTERVIEWER, UserRole.ADMIN]),
  body('title').isLength({ min: 3 }).trim(),
  body('intervieweeEmail').isEmail().normalizeEmail(),
  body('scheduledAt').isISO8601(),
  body('durationMinutes').isInt({ min: 15, max: 480 }),
  body('instructions').optional().isString()
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, intervieweeEmail, scheduledAt, durationMinutes, instructions } = req.body;
    const interviewer = req.user!;

    const userRepository = AppDataSource.getRepository(User);
    const interviewRepository = AppDataSource.getRepository(Interview);

    // Find interviewee
    const interviewee = await userRepository.findOne({ 
      where: { email: intervieweeEmail, role: UserRole.INTERVIEWEE } 
    });

    if (!interviewee) {
      return res.status(404).json({ error: 'Interviewee not found' });
    }

    // Create interview
    const interview = interviewRepository.create({
      title,
      instructions,
      interviewerId: interviewer.id,
      intervieweeId: interviewee.id,
      scheduledAt: new Date(scheduledAt),
      durationMinutes,
      roomToken: uuidv4(),
      status: InterviewStatus.SCHEDULED
    });

    await interviewRepository.save(interview);

    // Send email invite
    await sendInterviewInvite(interviewee.email, interview);

    logger.info(`Interview created: ${interview.id} by ${interviewer.email}`);

    res.status(201).json({
      id: interview.id,
      title: interview.title,
      scheduledAt: interview.scheduledAt,
      durationMinutes: interview.durationMinutes,
      status: interview.status,
      roomToken: interview.roomToken
    });
  } catch (error) {
    next(error);
  }
});

// Get interviews for current user
router.get('/', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const user = req.user!;
    const interviewRepository = AppDataSource.getRepository(Interview);

    const interviews = await interviewRepository.find({
      where: [
        { interviewerId: user.id },
        { intervieweeId: user.id }
      ],
      relations: ['interviewer', 'interviewee'],
      order: { scheduledAt: 'DESC' }
    });

    const formattedInterviews = interviews.map(interview => ({
      id: interview.id,
      title: interview.title,
      scheduledAt: interview.scheduledAt,
      durationMinutes: interview.durationMinutes,
      status: interview.status,
      interviewer: {
        id: interview.interviewer.id,
        name: interview.interviewer.name,
        email: interview.interviewer.email
      },
      interviewee: {
        id: interview.interviewee.id,
        name: interview.interviewee.name,
        email: interview.interviewee.email
      },
      isInterviewer: interview.interviewerId === user.id
    }));

    res.json(formattedInterviews);
  } catch (error) {
    next(error);
  }
});

// Get specific interview
router.get('/:id', [
  authenticateToken,
  param('id').isUUID()
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const user = req.user!;
    const interviewRepository = AppDataSource.getRepository(Interview);

    const interview = await interviewRepository.findOne({
      where: { id },
      relations: ['interviewer', 'interviewee', 'results']
    });

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found' });
    }

    // Check if user is participant
    if (interview.interviewerId !== user.id && interview.intervieweeId !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({
      id: interview.id,
      title: interview.title,
      instructions: interview.instructions,
      scheduledAt: interview.scheduledAt,
      durationMinutes: interview.durationMinutes,
      status: interview.status,
      startedAt: interview.startedAt,
      endedAt: interview.endedAt,
      interviewer: {
        id: interview.interviewer.id,
        name: interview.interviewer.name,
        email: interview.interviewer.email
      },
      interviewee: {
        id: interview.interviewee.id,
        name: interview.interviewee.name,
        email: interview.interviewee.email
      },
      results: interview.results?.filter(r => r.isVisible || interview.interviewerId === user.id),
      isInterviewer: interview.interviewerId === user.id
    });
  } catch (error) {
    next(error);
  }
});

// Update interview schedule
router.put('/:id/schedule', [
  authenticateToken,
  requireRole([UserRole.INTERVIEWER, UserRole.ADMIN]),
  param('id').isUUID(),
  body('scheduledAt').isISO8601(),
  body('durationMinutes').optional().isInt({ min: 15, max: 480 })
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { scheduledAt, durationMinutes } = req.body;
    const user = req.user!;

    const interviewRepository = AppDataSource.getRepository(Interview);
    const interview = await interviewRepository.findOne({
      where: { id, interviewerId: user.id },
      relations: ['interviewee']
    });

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found' });
    }

    if (interview.status !== InterviewStatus.SCHEDULED) {
      return res.status(400).json({ error: 'Cannot reschedule interview in current status' });
    }

    interview.scheduledAt = new Date(scheduledAt);
    if (durationMinutes) {
      interview.durationMinutes = durationMinutes;
    }

    await interviewRepository.save(interview);

    // Send update notification
    await sendInterviewUpdate(interview.interviewee.email, interview, 'rescheduled');

    logger.info(`Interview rescheduled: ${interview.id}`);

    res.json({
      id: interview.id,
      scheduledAt: interview.scheduledAt,
      durationMinutes: interview.durationMinutes
    });
  } catch (error) {
    next(error);
  }
});

// Cancel interview
router.delete('/:id', [
  authenticateToken,
  requireRole([UserRole.INTERVIEWER, UserRole.ADMIN]),
  param('id').isUUID()
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const user = req.user!;

    const interviewRepository = AppDataSource.getRepository(Interview);
    const interview = await interviewRepository.findOne({
      where: { id, interviewerId: user.id },
      relations: ['interviewee']
    });

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found' });
    }

    if (interview.status === InterviewStatus.COMPLETED) {
      return res.status(400).json({ error: 'Cannot cancel completed interview' });
    }

    interview.status = InterviewStatus.CANCELLED;
    await interviewRepository.save(interview);

    // Send cancellation notification
    await sendInterviewUpdate(interview.interviewee.email, interview, 'cancelled');

    logger.info(`Interview cancelled: ${interview.id}`);

    res.json({ message: 'Interview cancelled successfully' });
  } catch (error) {
    next(error);
  }
});

export { router as interviewRoutes };