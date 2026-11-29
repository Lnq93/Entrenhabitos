import express from 'express';
import { z } from 'zod';
import { createRequireAuth } from '../middleware/auth.js';
import {
  createPublicRequest,
  deleteMyAccountPermanently,
  exportMyPersonalData,
  extractClientMetadata,
  getLegalDocuments,
  getMyPrivacyStatus,
  rectifyMyProfile,
  updatePrivacyPreferences
} from '../services/legalService.js';

const publicRequestSchema = z.object({
  nombre: z.string().trim().min(2, 'Ingresá tu nombre completo').max(120),
  email: z.string().trim().email('Ingresá un correo válido').max(150),
  motivo: z.string().trim().min(5, 'Contanos brevemente tu solicitud o consulta').max(1000),
  tipo: z.enum(['ARREPENTIMIENTO', 'CONSULTA_LEGAL']).optional().default('ARREPENTIMIENTO')
});

const preferencesSchema = z.object({
  aceptoComunicaciones: z.boolean(),
  renovarConsentimiento: z.boolean().optional().default(false)
});

const rectifySchema = z
  .object({
    nombre: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(120).optional(),
    edad: z.number().int().min(14).max(110).nullable().optional(),
    profesion: z.string().trim().max(120).nullable().optional()
  })
  .refine((v) => v.nombre !== undefined || v.edad !== undefined || v.profesion !== undefined, {
    message: 'Indicá al menos un campo para rectificar'
  });

const deleteAccountSchema = z.object({
  confirmacion: z.string().trim().refine((v) => v === 'ELIMINAR MI CUENTA', {
    message: 'Debés escribir exactamente "ELIMINAR MI CUENTA" para confirmar la supresión definitiva'
  })
});

export function createLegalRouter(db) {
  const router = express.Router();
  const requireAuth = createRequireAuth(db);

  router.get('/documents', (_req, res) => {
    res.json(getLegalDocuments());
  });

  router.post('/arrepentimiento', async (req, res, next) => {
    try {
      const parsed = publicRequestSchema.parse(req.body);
      const result = await createPublicRequest(db, parsed);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/my-privacy', requireAuth, async (req, res, next) => {
    try {
      const result = await getMyPrivacyStatus(db, req.user.id);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/my-privacy/preferences', requireAuth, async (req, res, next) => {
    try {
      const parsed = preferencesSchema.parse(req.body);
      const result = await updatePrivacyPreferences(db, req.user.id, parsed, extractClientMetadata(req));
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/my-data/export', requireAuth, async (req, res, next) => {
    try {
      const result = await exportMyPersonalData(db, req.user.id);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/my-data/rectify', requireAuth, async (req, res, next) => {
    try {
      const parsed = rectifySchema.parse(req.body);
      const result = await rectifyMyProfile(db, req.user.id, parsed);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.delete('/my-account', requireAuth, async (req, res, next) => {
    try {
      deleteAccountSchema.parse(req.body || {});
      const result = await deleteMyAccountPermanently(db, req.user.id);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
