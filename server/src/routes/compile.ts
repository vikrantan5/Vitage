import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { AppDataSource } from '../config/database';
import { CodeRun, ProgrammingLanguage } from '../entities/CodeRun';
import { Interview } from '../entities/Interview';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { executeCode } from '../services/codeExecutionService';
import { logger } from '../utils/logger';

const router = Router();

// Execute code
router.post('/', [
  authenticateToken,
  body('interviewId').isUUID(),
  body('language').isIn(Object.values(ProgrammingLanguage)),
  body('sourceCode').isLength({ min: 1 }),
  body('stdin').optional().isString()
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { interviewId, language, sourceCode, stdin } = req.body;
    const user = req.user!;

    const interviewRepository = AppDataSource.getRepository(Interview);
    const codeRunRepository = AppDataSource.getRepository(CodeRun);

    // Verify user is participant in the interview
    const interview = await interviewRepository.findOne({
      where: { id: interviewId }
    });

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found' });
    }

    if (interview.interviewerId !== user.id && interview.intervieweeId !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Create code run record
    const codeRun = codeRunRepository.create({
      interviewId,
      userId: user.id,
      language,
      sourceCode,
      stdin: stdin || '',
      status: 'pending'
    });

    await codeRunRepository.save(codeRun);

    try {
      // Execute code
      const result = await executeCode(language, sourceCode, stdin);

      // Update code run with results
      codeRun.stdout = result.stdout;
      codeRun.stderr = result.stderr;
      codeRun.exitCode = result.exitCode;
      codeRun.executionTime = result.executionTime;
      codeRun.memoryUsage = result.memoryUsage;
      codeRun.status = 'completed';

      await codeRunRepository.save(codeRun);

      logger.info(`Code executed successfully: ${codeRun.id}`);

      res.json({
        id: codeRun.id,
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
        executionTime: result.executionTime,
        memoryUsage: result.memoryUsage,
        status: 'completed'
      });
    } catch (executionError) {
      // Update code run with error
      codeRun.stderr = executionError.message;
      codeRun.status = 'error';
      await codeRunRepository.save(codeRun);

      logger.error(`Code execution failed: ${codeRun.id}`, executionError);

      res.status(500).json({
        id: codeRun.id,
        error: 'Code execution failed',
        stderr: executionError.message,
        status: 'error'
      });
    }
  } catch (error) {
    next(error);
  }
});

// Get code run history for interview
router.get('/history/:interviewId', [
  authenticateToken
], async (req: AuthRequest, res, next) => {
  try {
    const { interviewId } = req.params;
    const user = req.user!;

    const interviewRepository = AppDataSource.getRepository(Interview);
    const codeRunRepository = AppDataSource.getRepository(CodeRun);

    // Verify user is participant in the interview
    const interview = await interviewRepository.findOne({
      where: { id: interviewId }
    });

    if (!interview) {
      return res.status(404).json({ error: 'Interview not found' });
    }

    if (interview.interviewerId !== user.id && interview.intervieweeId !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const codeRuns = await codeRunRepository.find({
      where: { interviewId },
      relations: ['user'],
      order: { createdAt: 'DESC' }
    });

    const formattedRuns = codeRuns.map(run => ({
      id: run.id,
      language: run.language,
      sourceCode: run.sourceCode,
      stdin: run.stdin,
      stdout: run.stdout,
      stderr: run.stderr,
      exitCode: run.exitCode,
      executionTime: run.executionTime,
      memoryUsage: run.memoryUsage,
      status: run.status,
      createdAt: run.createdAt,
      user: {
        id: run.user.id,
        name: run.user.name
      }
    }));

    res.json(formattedRuns);
  } catch (error) {
    next(error);
  }
});

export { router as compileRoutes };