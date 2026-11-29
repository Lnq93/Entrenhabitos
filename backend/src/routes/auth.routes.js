import express from 'express';
import { z } from 'zod';
import { createRequireAuth } from '../middleware/auth.js';
import {
  getCurrentUser,
  listDemoAccounts,
  loginWithCredentials,
  loginWithDemoAccount,
  registerStudent
} from '../services/authService.js';
import { extractClientMetadata } from '../services/legalService.js';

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

  return router;
}
