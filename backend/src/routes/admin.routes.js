import express from 'express';
import { z } from 'zod';
import { createRequireAuth, requireRole } from '../middleware/auth.js';
import { getRequestClientInfo } from '../services/auditService.js';
import {
  changeAdminPassword,
  getAdminTelemetry,
  getLegalAuditOverview,
  listSecurityLogs,
  updateLegalRequestStatus
} from '../services/adminService.js';

const updateRequestSchema = z.object({
  estado: z.enum(['recibida', 'en_revision', 'completada']),
  notaAdmin: z.string().max(400).optional()
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Ingresa tu contrasena actual'),
  newPassword: z.string().min(10, 'La nueva contrasena debe tener minimo 10 caracteres').max(100)
});

export function createAdminRouter(db) {
  const router = express.Router();
  const requireAuth = createRequireAuth(db);

  router.use(requireAuth, requireRole('ADMIN'));

  router.get('/telemetry', async (_req, res, next) => {
    try {
      const telemetry = await getAdminTelemetry(db);
      res.json(telemetry);
    } catch (error) {
      next(error);
    }
  });

  router.get('/security-logs', async (req, res, next) => {
    try {
      const logs = await listSecurityLogs(db, {
        statusMin: req.query.statusMin,
        codigoEvento: req.query.codigoEvento,
        nivel: req.query.nivel,
        limit: req.query.limit
      });
      res.json({ logs });
    } catch (error) {
      next(error);
    }
  });

  router.get('/legal-audit', async (req, res, next) => {
    try {
      const audit = await getLegalAuditOverview(db, { limit: req.query.limit });
      res.json(audit);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/legal-requests/:requestId', async (req, res, next) => {
    try {
      const parsed = updateRequestSchema.parse(req.body);
      const updated = await updateLegalRequestStatus(
        db,
        req.user,
        req.params.requestId,
        parsed,
        getRequestClientInfo(req)
      );
      res.json({ solicitud: updated });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/me/password', async (req, res, next) => {
    try {
      const parsed = changePasswordSchema.parse(req.body);
      const result = await changeAdminPassword(db, req.user.id, parsed, getRequestClientInfo(req));
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
