import express from 'express';
import { z } from 'zod';
import { createRequireAuth } from '../middleware/auth.js';
import {
  changeMyPassword,
  getCurrentUser,
  listDemoAccounts,
  loginWithCredentials,
  loginWithDemoAccount,
  logoutAllSessions,
  registerStudent,
  requestPasswordReset,
  resendVerificationEmail,
  resetPasswordWithToken,
  updateMyProfile,
  verifyEmailWithToken
} from '../services/authService.js';
import { extractClientMetadata } from '../services/legalService.js';
import { getRequestClientInfo } from '../services/auditService.js';

const demoLoginSchema = z
  .object({
    identifier: z.union([z.string().min(1), z.number().int().positive()]).optional(),
    codigoExterno: z.string().min(1).optional(),
    id: z.union([z.string().min(1), z.number().int().positive()]).optional()
  })
  .refine((v) => v.identifier !== undefined || v.codigoExterno !== undefined || v.id !== undefined, {
    message: 'Debes indicar identifier, codigoExterno o id'
  });

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

const registerSchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8, 'La contrasena debe tener al menos 8 caracteres').max(100),
  edad: z.number().int().min(14).max(110).nullable().optional(),
  profesion: z.string().trim().max(120).nullable().optional(),
  aceptoTerminos: z.boolean().refine((v) => v === true, {
    message: 'Debes aceptar los Términos, Política de Privacidad y declaración de Aptitud Física'
  }),
  aceptoDatosSensibles: z.boolean().refine((v) => v === true, {
    message: 'Debes otorgar consentimiento expreso para tus datos de bienestar y transferencia cloud (Ley 25.326)'
  }),
  aceptoComunicaciones: z.boolean().optional().default(true)
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email()
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(20).max(200),
  newPassword: z.string().min(8, 'La contrasena debe tener al menos 8 caracteres').max(100)
});

const verifyEmailSchema = z.object({
  token: z.string().trim().min(20).max(200)
});

const updateProfileSchema = z
  .object({
    nombre: z.string().trim().min(2).max(120).optional(),
    edad: z.number().int().min(14).max(110).nullable().optional(),
    profesion: z.string().trim().max(120).nullable().optional(),
    avatar: z.string().trim().max(30).optional(),
    avatarUrl: z.string().max(90000).nullable().optional(),
    temaUi: z.enum(['dark', 'light', 'cobalt', 'botanical', 'obsidian']).optional()
  })
  .strict();

const changeMyPasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Ingresa tu contrasena actual'),
  newPassword: z.string().min(8, 'La nueva contrasena debe tener minimo 8 caracteres').max(100)
});

export function createAuthRouter(db) {
  const router = express.Router();
  const requireAuth = createRequireAuth(db);

  router.get('/demo-accounts', async (_req, res, next) => {
    try {
      const accounts = await listDemoAccounts(db);
      res.json({ accounts });
    } catch (error) {
      next(error);
    }
  });

  router.post('/demo-login', async (req, res, next) => {
    try {
      const parsed = demoLoginSchema.parse(req.body);
      const identifier = parsed.identifier ?? parsed.codigoExterno ?? parsed.id;
      const result = await loginWithDemoAccount(db, identifier);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const parsed = loginSchema.parse(req.body);
      const result = await loginWithCredentials(db, parsed, extractClientMetadata(req));
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/register', async (req, res, next) => {
    try {
      const parsed = registerSchema.parse(req.body);
      const result = await registerStudent(db, parsed, extractClientMetadata(req));
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const user = await getCurrentUser(db, req.user.id);
      res.json({ user });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/me/profile', requireAuth, async (req, res, next) => {
    try {
      const parsed = updateProfileSchema.parse(req.body || {});
      const user = await updateMyProfile(db, req.user.id, parsed);
      res.json({ user });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/me/password', requireAuth, async (req, res, next) => {
    try {
      const parsed = changeMyPasswordSchema.parse(req.body);
      const result = await changeMyPassword(db, req.user.id, parsed, getRequestClientInfo(req));
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/me/logout-all', requireAuth, async (req, res, next) => {
    try {
      const keepCurrent = Boolean(req.body?.keepCurrent);
      const result = await logoutAllSessions(
        db,
        req.user.id,
        { keepCurrent },
        getRequestClientInfo(req)
      );
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/forgot-password', async (req, res, next) => {
    try {
      const parsed = forgotPasswordSchema.parse(req.body);
      const result = await requestPasswordReset(db, parsed, getRequestClientInfo(req));
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/reset-password', async (req, res, next) => {
    try {
      const parsed = resetPasswordSchema.parse(req.body);
      const result = await resetPasswordWithToken(db, parsed, getRequestClientInfo(req));
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/verify-email', async (req, res, next) => {
    try {
      const parsed = verifyEmailSchema.parse(req.body);
      const result = await verifyEmailWithToken(db, parsed);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/resend-verification', requireAuth, async (req, res, next) => {
    try {
      const result = await resendVerificationEmail(db, req.user.id);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
