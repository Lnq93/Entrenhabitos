import express from 'express';
import { z } from 'zod';
import { createRequireAuth } from '../middleware/auth.js';
import {
  getUserPushStatus,
  getVapidStatus,
  subscribeUserPush,
  unsubscribeUserPush
} from '../services/pushService.js';

const subscribeSchema = z.object({
  endpoint: z.string().min(12).max(2000),
  keys: z.object({
    p256dh: z.string().min(10).max(500),
    auth: z.string().min(6).max(500)
  })
});

export function createPushRouter(db) {
  const router = express.Router();
  const requireAuth = createRequireAuth(db);

  router.get('/vapid-public-key', (_req, res) => {
    res.json(getVapidStatus());
  });

  router.get('/status', requireAuth, async (req, res, next) => {
    try {
      const status = await getUserPushStatus(db, req.user.id);
      res.json(status);
    } catch (error) {
      next(error);
    }
  });

  router.post('/subscribe', requireAuth, async (req, res, next) => {
    try {
      const parsed = subscribeSchema.parse(req.body || {});
      const sub = await subscribeUserPush(db, req.user.id, {
        ...parsed,
        userAgent: req.headers['user-agent'] || ''
      });
      res.status(201).json({ ok: true, subscriptionId: sub.id });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/subscribe', requireAuth, async (req, res, next) => {
    try {
      const result = await unsubscribeUserPush(db, req.user.id, {
        endpoint: req.body?.endpoint || req.query?.endpoint || ''
      });
      res.json({ ok: true, ...result });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
