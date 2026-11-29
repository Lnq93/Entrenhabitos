import express from 'express';
import { z } from 'zod';
import { createRequireAuth, requireRole } from '../middleware/auth.js';
import {
  applyPrescription,
  getDashboard,
  getStudentDossier,
  listInterviews,
  searchStudents,
  updateInterview
} from '../services/coachService.js';

const prescriptionSchema = z.object({
  tipo: z.enum(['MENSAJE_RESCATE', 'SEMANA_DESCARGA', 'CALIBRAR_FRECUENCIA', 'ACUERDO_1A1']),
  mensaje: z.string().trim().max(1000).optional(),
  frecuenciaObjetivo: z.number().int().min(1).max(7).optional(),
  payload: z
    .record(z.string().max(64), z.union([z.string().max(500), z.number(), z.boolean(), z.null()]))
    .refine((obj) => Object.keys(obj).length <= 20 && JSON.stringify(obj).length <= 4096, {
      message: 'El payload de la prescripcion excede el tamano maximo permitido'
    })
    .optional()
});

const updateInterviewSchema = z
  .object({
    estado: z.enum(['pendiente', 'confirmada', 'completada', 'cancelada']).optional(),
    fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    hora: z.string().min(3).max(10).optional(),
    acuerdoSesion: z.string().max(1500).nullable().optional(),
    puntosAbordadosCount: z.number().int().min(0).max(50).optional()
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar la entrevista'
  });

export function createCoachRouter(db) {
  const router = express.Router();
  const requireAuth = createRequireAuth(db);
  router.use(requireAuth, requireRole('COACH', 'ADMIN'));

  router.get('/dashboard', async (req, res, next) => {
    try {
      const dashboard = await getDashboard(db, req.user.id, req.user.rol);
      res.json(dashboard);
    } catch (error) {
      next(error);
    }
  });

  router.get('/students', async (req, res, next) => {
    try {
      const alumnos = await searchStudents(
        db,
        req.user.id,
        { q: req.query.q, risk: req.query.risk },
        req.user.rol
      );
      res.json({ alumnos });
    } catch (error) {
      next(error);
    }
  });

  router.get('/students/:studentId/dossier', async (req, res, next) => {
    try {
      const dossier = await getStudentDossier(db, req.user.id, req.params.studentId, req.user.rol);
      res.json(dossier);
    } catch (error) {
      next(error);
    }
  });

  router.post('/students/:studentId/prescriptions', async (req, res, next) => {
    try {
      const parsed = prescriptionSchema.parse(req.body);
      const result = await applyPrescription(db, req.user.id, req.params.studentId, parsed, req.user.rol);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/interviews', async (req, res, next) => {
    try {
      const interviews = await listInterviews(db, req.user.id, req.user.rol);
      res.json({ interviews });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/interviews/:interviewId', async (req, res, next) => {
    try {
      const parsed = updateInterviewSchema.parse(req.body);
      const interview = await updateInterview(db, req.user.id, req.params.interviewId, parsed, req.user.rol);
      res.json({ interview });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
