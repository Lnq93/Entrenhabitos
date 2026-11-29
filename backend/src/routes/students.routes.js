import express from 'express';
import { z } from 'zod';
import { createRequireAuth, requireStudentAccess } from '../middleware/auth.js';
import {
  completeOnboarding,
  evaluateIntervention,
  getStudentSummary,
  markPrescriptionRead,
  movePlanSessionToWildcard,
  scheduleInterview,
  submitCheckIn,
  updateWeeklyPlan
} from '../services/studentService.js';

const onboardingSchema = z
  .object({
    q_historial: z.string().min(1).max(80).optional(),
    q_motivo_abandono: z.string().min(1).max(80).optional(),
    q_reaccion_fallo: z.string().min(1).max(80).optional(),
    q_disponibilidad: z.union([z.string().min(1).max(80), z.number().int().min(1).max(7)]).optional(),
    q_version_minima: z.string().min(1).max(80).optional()
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar las respuestas del cuestionario de diagnostico'
  });

const dayPlanSchema = z.object({
  dia: z.string().min(2).max(20),
  nombreSesion: z.string().min(2).max(120),
  bloqueHorario: z.string().max(20).nullable().optional(),
  gatilloCotidiano: z.string().max(180).nullable().optional(),
  esDiaComodin: z.boolean().optional(),
  preferirMinima: z.boolean().optional(),
  ideal: z.object({
    titulo: z.string().min(2).max(140),
    duracionMin: z.number().int().min(20).max(120),
    ejercicios: z.array(z.string()).default([])
  }),
  minima: z.object({
    titulo: z.string().min(2).max(140),
    duracionMin: z.number().int().min(5).max(35),
    ejercicios: z.array(z.string()).default([])
  })
});

const updatePlanSchema = z.object({
  frecuenciaObjetivo: z.number().int().min(1).max(7),
  preferirMinima: z.boolean().optional(),
  dias: z.array(dayPlanSchema).optional()
});

const checkInSchema = z.object({
  estado: z.enum(['ideal', 'minima', 'missed', 'descanso_protegido']),
  barreraId: z.string().min(1).nullable().optional(),
  dificultad: z.number().int().min(1).max(5).nullable().optional(),
  energia: z.number().int().min(1).max(5).nullable().optional(),
  tiempoRealMin: z.number().int().min(0).max(240).optional(),
  tiempoRegistroSeg: z.number().int().min(0).max(600).optional(),
  modoAdaptado: z.string().max(40).nullable().optional(),
  notas: z.string().max(500).optional(),
  sesionDualId: z.number().int().positive().nullable().optional(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()
});

const feedbackSchema = z
  .object({
    feedback: z.enum(['si', 'parcial', 'no']).optional(),
    helped: z.union([z.boolean(), z.enum(['si', 'parcial', 'no'])]).optional()
  })
  .refine((v) => v.feedback !== undefined || v.helped !== undefined, {
    message: 'Debes indicar feedback (si | parcial | no)'
  });

const scheduleInterviewSchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  hora: z.string().min(3).max(10).optional(),
  notas: z.string().max(1000).optional()
});

const moveToWildcardSchema = z.object({
  fromOrdenDia: z.number().int().min(1).max(7).nullable().optional()
});

export function createStudentsRouter(db) {
  const router = express.Router();
  const requireAuth = createRequireAuth(db);
  const studentGuard = [requireAuth, requireStudentAccess(db)];

  router.get('/:studentId/summary', ...studentGuard, async (req, res, next) => {
    try {
      const summary = await getStudentSummary(db, req.targetStudent.id);
      res.json(summary);
    } catch (error) {
      next(error);
    }
  });

  router.post('/:studentId/onboarding', ...studentGuard, async (req, res, next) => {
    try {
      const answers = onboardingSchema.parse(req.body);
      const result = await completeOnboarding(db, req.targetStudent.id, answers);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.put('/:studentId/plan', ...studentGuard, async (req, res, next) => {
    try {
      const planPayload = updatePlanSchema.parse(req.body);
      const summary = await updateWeeklyPlan(db, req.targetStudent.id, planPayload);
      res.json(summary);
    } catch (error) {
      next(error);
    }
  });

  router.post('/:studentId/plan/move-to-wildcard', ...studentGuard, async (req, res, next) => {
    try {
      const parsed = moveToWildcardSchema.parse(req.body || {});
      const result = await movePlanSessionToWildcard(db, req.targetStudent.id, parsed);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/:studentId/checkins', ...studentGuard, async (req, res, next) => {
    try {
      const checkInPayload = checkInSchema.parse(req.body);
      const result = await submitCheckIn(db, req.targetStudent.id, checkInPayload);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/:studentId/interventions/:appliedId/feedback', ...studentGuard, async (req, res, next) => {
    try {
      const parsed = feedbackSchema.parse(req.body);
      let normalized = parsed.feedback;
      if (!normalized) {
        normalized = parsed.helped === true ? 'si' : parsed.helped === 'parcial' ? 'parcial' : parsed.helped === 'si' ? 'si' : 'no';
      }
      const result = await evaluateIntervention(db, req.targetStudent.id, req.params.appliedId, normalized);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:studentId/prescriptions/:prescriptionId/read', ...studentGuard, async (req, res, next) => {
    try {
      const result = await markPrescriptionRead(db, req.targetStudent.id, req.params.prescriptionId);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/:studentId/interviews', ...studentGuard, async (req, res, next) => {
    try {
      const payload = scheduleInterviewSchema.parse(req.body || {});
      const interview = await scheduleInterview(db, req.targetStudent.id, payload);
      res.status(201).json({ interview });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
