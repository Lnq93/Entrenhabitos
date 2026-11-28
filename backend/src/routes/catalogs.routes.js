import express from 'express';
import { ARCHETYPES_CATALOG, ONBOARDING_QUESTIONS } from '../../../js/demo_data.js';

export function createCatalogsRouter(db) {
  const router = express.Router();

  router.get('/', async (_req, res, next) => {
    try {
      const [barriersRes, interventionsRes] = await Promise.all([
        db.query(`SELECT * FROM catalogo_barreras ORDER BY codigo_corto ASC`),
        db.query(`SELECT * FROM catalogo_intervenciones ORDER BY codigo ASC`)
      ]);

      res.json({
        barreras: barriersRes.rows.map((b) => ({
          id: b.id,
          codigoCorto: b.codigo_corto,
          nombre: b.nombre,
          categoria: b.categoria,
          descripcion: b.descripcion,
          impactoTipico: b.impacto_tipico,
          icono: b.icono
        })),
        intervenciones: interventionsRes.rows.map((i) => ({
          id: i.id,
          codigo: i.codigo,
          titulo: i.titulo,
          tipo: i.tipo,
          badge: i.badge,
          duracionEstimadaMin: i.duracion_estimada_min,
          descripcion: i.descripcion,
          fundamentoConductual: i.fundamento_conductual,
          pasosAccion: i.pasos_accion_json || []
        })),
        preguntasOnboarding: ONBOARDING_QUESTIONS,
        arquetipos: ARCHETYPES_CATALOG
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
