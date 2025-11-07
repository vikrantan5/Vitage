import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { AppDataSource } from '../config/database';
import { User, UserRole } from '../entities/User';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// Get all users (Admin only)
router.get('/', [
  authenticateToken,
  requireRole([UserRole.ADMIN])
], async (req: AuthRequest, res, next) => {
  try {
    const userRepository = AppDataSource.getRepository(User);
    const users = await userRepository.find({
      select: ['id', 'name', 'email', 'role', 'isActive', 'createdAt', 'lastLoginAt']
    });

    res.json(users);
  } catch (error) {
    next(error);
  }
});

// Search interviewees by email
router.get('/search/interviewees', [
  authenticateToken,
  requireRole([UserRole.INTERVIEWER, UserRole.ADMIN])
], async (req: AuthRequest, res, next) => {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string') {
      return res.status(400).json({ error: 'Search query required' });
    }

    const userRepository = AppDataSource.getRepository(User);
    const users = await userRepository
      .createQueryBuilder('user')
      .where('user.role = :role', { role: UserRole.INTERVIEWEE })
      .andWhere('user.isActive = true')
      .andWhere('(user.email ILIKE :query OR user.name ILIKE :query)', { query: `%${q}%` })
      .select(['user.id', 'user.name', 'user.email'])
      .limit(10)
      .getMany();

    res.json(users);
  } catch (error) {
    next(error);
  }
});

// Update user status (Admin only)
router.patch('/:id/status', [
  authenticateToken,
  requireRole([UserRole.ADMIN]),
  body('isActive').isBoolean()
], async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { isActive } = req.body;

    const userRepository = AppDataSource.getRepository(User);
    const user = await userRepository.findOne({ where: { id } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.isActive = isActive;
    await userRepository.save(user);

    res.json({ message: 'User status updated successfully' });
  } catch (error) {
    next(error);
  }
});

export { router as userRoutes };