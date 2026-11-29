import express from 'express';
import { z } from 'zod';
import { createRequireAuth } from '../middleware/auth.js';
import { getRequestClientInfo } from '../services/auditService.js';
import {
  createAuthenticationOptions,
  createRegistrationOptionsForUser,
  deleteUserCredential,
  listUserCredentials,
  verifyAndSaveRegistration,
  verifyAuthenticationAndLogin
} from '../services/webauthnService.js';

const registerVerifySchema = z.object({
  response: z.record(z.string(), z.any()),
  nombreDispositivo: z.string().trim().max(100).optional()
});

const loginOptionsSchema = z.object({
  email: z.string().trim().email().optional().or(z.literal(''))
});

const loginVerifySchema = z.object({
  response: z.record(z.string(), z.any()),
  challenge: z.string().min(10).max(255)
});

export function createWebAuthnRouter(db) {
  const router = express.Router();
  const requireAuth = createRequireAuth(db);

  router.get('/credentials', requireAuth, async (req, res, next) => {
    try {
      const credentials = await listUserCredentials(db, req.user.id);
      res.json({ credentials });
    } catch (error) {
      next(error);
    }
  });

  router.post('/register/options', requireAuth, async (req, res, next) => {
    try {
      const options = await createRegistrationOptionsForUser(db, req, req.user.id);
      res.json({ options });
    } catch (error) {
      next(error);
    }
  });

  router.post('/register/verify', requireAuth, async (req, res, next) => {
    try {
      const parsed = registerVerifySchema.parse(req.body || {});
      const credential = await verifyAndSaveRegistration(
        db,
        req,
        req.user.id,
        parsed,
        getRequestClientInfo(req)
      );
      res.status(201).json({ credential });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/credentials/:id', requireAuth, async (req, res, next) => {
    try {
      const result = await deleteUserCredential(db, req.user.id, req.params.id);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/login/options', async (req, res, next) => {
    try {
      const parsed = loginOptionsSchema.parse(req.body || {});
      const options = await createAuthenticationOptions(db, req, parsed);
      res.json({ options });
    } catch (error) {
      next(error);
    }
  });

  router.post('/login/verify', async (req, res, next) => {
    try {
      const parsed = loginVerifySchema.parse(req.body || {});
      const result = await verifyAuthenticationAndLogin(
        db,
        req,
        parsed,
        getRequestClientInfo(req)
      );
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
