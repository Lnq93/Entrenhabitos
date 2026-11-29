import express from 'express';
import { z } from 'zod';
import { createRequireAuth, requireRole } from '../middleware/auth.js';
import { getRequestClientInfo } from '../services/auditService.js';
import {
  assignUserCoach,
  changeAdminPassword,
  exportExecutiveReport,
  getAdminTelemetry,
  getExecutiveReport,
  getLegalAuditOverview,
  listAdminUsers,
  listSecurityLogs,
  revokeUserSessions,
  updateLegalRequestStatus,
  updateUserStatus
} from '../services/adminService.js';

const updateRequestSchema = z.object({
  estado: z.enum(['recibida', 'en_revision', 'completada']),
  notaAdmin: z.string().max(400).optional()
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Ingresa tu contrasena actual'),
  newPassword: z.string().min(10, 'La nueva contrasena debe tener minimo 10 caracteres').max(100)
});

const assignCoachSchema = z.object({
  coachId: z.number().int().positive().nullable()
});

const userStatusSchema = z.object({
  activo: z.boolean()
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

  router.get('/executive-report', async (_req, res, next) => {
    try {
      const report = await getExecutiveReport(db);
      res.json(report);
    } catch (error) {
      next(error);
    }
  });

  router.get('/users', async (_req, res, next) => {
    try {
      const users = await listAdminUsers(db);
      res.json({ users });
    } catch (error) {
      next(error);
    }
  });

  router.post('/users/:userId/revoke-sessions', async (req, res, next) => {
    try {
      const result = await revokeUserSessions(db, req.user, req.params.userId, getRequestClientInfo(req));
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/users/:userId/coach', async (req, res, next) => {
    try {
      const parsed = assignCoachSchema.parse(req.body || {});
      const result = await assignUserCoach(db, req.user, req.params.userId, parsed, getRequestClientInfo(req));
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/users/:userId/status', async (req, res, next) => {
    try {
      const parsed = userStatusSchema.parse(req.body || {});
      const result = await updateUserStatus(db, req.user, req.params.userId, parsed, getRequestClientInfo(req));
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/export-report', async (req, res, next) => {
    try {
      const exported = await exportExecutiveReport(db, { format: req.query.format || 'json' });
      res.setHeader('Content-Type', exported.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`);
      res.send(exported.body);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
