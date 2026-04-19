"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const prisma_1 = require("../lib/prisma");
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const notifications_1 = require("../services/notifications");
const router = (0, express_1.Router)();
exports.notificationRouter = router;
const paginationSchema = zod_1.z.object({
    page: zod_1.z.string().default('1'),
    limit: zod_1.z.string().default('20'),
});
// Get my notifications
router.get('/', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { page, limit } = paginationSchema.parse(req.query);
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;
    const [notifications, unreadCount, total] = await Promise.all([
        (0, notifications_1.getUserNotifications)(req.user.userId, limitNum, offset),
        (0, notifications_1.getUnreadCount)(req.user.userId),
        prisma_1.prisma.notification.count({ where: { userId: req.user.userId } }),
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
router.get('/unread-count', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const count = await (0, notifications_1.getUnreadCount)(req.user.userId);
    res.json({ count });
}));
// Mark notification as read
router.patch('/:id/read', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    await (0, notifications_1.markAsRead)(id, req.user.userId);
    res.json({ message: 'Bildirim okundu olarak işaretlendi' });
}));
// Mark all notifications as read
router.patch('/read-all', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    await (0, notifications_1.markAllAsRead)(req.user.userId);
    res.json({ message: 'Tüm bildirimler okundu olarak işaretlendi' });
}));
// Delete notification
router.delete('/:id', auth_1.authenticate, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    await prisma_1.prisma.notification.deleteMany({
        where: {
            id,
            userId: req.user.userId,
        },
    });
    res.status(204).send();
}));
//# sourceMappingURL=notifications.js.map