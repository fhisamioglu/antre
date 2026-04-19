import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate } from '../middleware/auth';
import { getUserNotifications, getUnreadCount, markAsRead, markAllAsRead } from '../services/notifications';

const router = Router();

const paginationSchema = z.object({
  page: z.string().default('1'),
  limit: z.string().default('20'),
});

// Get my notifications
router.get('/', authenticate, asyncHandler(async (req: any, res: Response) => {
  const { page, limit } = paginationSchema.parse(req.query);
  
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  
  const [notifications, unreadCount, total] = await Promise.all([
    getUserNotifications(req.user.userId, limitNum, offset),
    getUnreadCount(req.user.userId),
    prisma.notification.count({ where: { userId: req.user.userId } }),
  ]);
  
  res.json({
    notifications,
    unreadCount,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
}));

// Get unread count only
router.get('/unread-count', authenticate, asyncHandler(async (req: any, res: Response) => {
  const count = await getUnreadCount(req.user.userId);
  res.json({ count });
}));

// Mark notification as read
router.patch('/:id/read', authenticate, asyncHandler(async (req: any, res: Response) => {
  const { id } = req.params;
  
  await markAsRead(id, req.user.userId);
  
  res.json({ message: 'Bildirim okundu olarak işaretlendi' });
}));

// Mark all notifications as read
router.patch('/read-all', authenticate, asyncHandler(async (req: any, res: Response) => {
  await markAllAsRead(req.user.userId);
  
  res.json({ message: 'Tüm bildirimler okundu olarak işaretlendi' });
}));

// Delete notification
router.delete('/:id', authenticate, asyncHandler(async (req: any, res: Response) => {
  const { id } = req.params;
  
  await prisma.notification.deleteMany({
    where: {
      id,
      userId: req.user.userId,
    },
  });
  
  res.status(204).send();
}));

export { router as notificationRouter };
