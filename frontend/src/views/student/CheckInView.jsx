import { useEffect, useState } from 'react';
import { Zap, Shield, XCircle, Leaf, Info, CheckCircle2 } from 'lucide-react';

const STATUS_OPTIONS = [
  {
    value: 'ideal',
    label: 'Hice Ideal',
    sub: '45-60 min',
    icon: Zap,
    activeClass: 'border-lime-400 bg-lime-500/20 text-lime-200'
  },
  {
    value: 'minima',
    label: 'Versión Mínima',
    sub: '15-20 min (Escudo)',
    icon: Shield,
    activeClass: 'border-amber-400 bg-amber-500/20 text-amber-200'
  },
  {
    value: 'missed',
    label: 'No Pude Hoy',
    sub: 'Sin culpa, analizar',
    icon: XCircle,
    activeClass: 'border-red-400 bg-red-500/15 text-red-200'
  },
  {
    value: 'descanso_protegido',
    label: 'Descanso Protegido',
    sub: 'Recuperación activa',
    icon: Leaf,
    activeClass: 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
  }
];

export function CheckInView({ catalogs, preset, onSubmitCheckIn, onEvaluateFeedback }) {
  const [estado, setEstado] = useState(preset?.estado || 'minima');
  const [barreraId, setBarreraId] = useState(preset?.barreraId || '');
  const [energia, setEnergia] = useState(3);
  const [dificultad, setDificultad] = useState(3);
  const [notas, setNotas] = useState('');
  const [startedAt] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [feedbackSent, setFeedbackSent] = useState(null);

  useEffect(() => {
    if (preset?.estado) {
      setEstado(preset.estado);
      setBarreraId(preset.barreraId || '');
    }
  }, [preset]);

  const requiresBarrier = estado === 'minima' || estado === 'missed';
  const barriers = catalogs?.barreras || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (requiresBarrier && !barreraId) {
      setError('Contanos qué te frenó hoy para darte una mejor idea.');
      return;
    }
    setBusy(true);
    try {
      const elapsedSec = Math.max(5, Math.min(300, Math.round((Date.now() - startedAt) / 1000)));
      const res = await onSubmitCheckIn({
        estado,
        barreraId: requiresBarrier ? barreraId : null,
        energia,
        dificultad,
        tiempoRegistroSeg: elapsedSec,
        modoAdaptado: preset?.modoAdaptado || null,
        notas: notas.trim()
      });
      setResult(res);
      setFeedbackSent(null);
      setNotas('');
    } catch (err) {
      setError(err.message || 'No se pudo registrar el check-in');
    } finally {
      setBusy(false);
    }
  };

  const handleFeedback = async (fb) => {
    if (!result?.appliedInterventionId) return;
    setBusy(true);
    try {
      const fbRes = await onEvaluateFeedback(result.appliedInterventionId, fb);
      setFeedbackSent({ choice: fb, weight: fbRes.pesoEfectividad });
    } catch (err) {
      setError(err.message || 'Error enviando valoración');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-fade-up">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-5 shadow-lg"
      >
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-lime-400">
            Registro diario
          </span>
          <h2 className="text-lg font-extrabold text-white">¿Cómo te fue hoy?</h2>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {STATUS_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = estado === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setEstado(opt.value);
                  setError('');
                }}
                className={`rounded-xl border p-3.5 text-left transition min-h-[72px] ${
                  active
                    ? opt.activeClass
                    : 'border-slate-700/80 bg-slate-950/60 text-slate-300 hover:border-slate-500'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs md:text-sm">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{opt.label}</span>
                </div>
                <p className="mt-1 text-[11px] opacity-80">{opt.sub}</p>
              </button>
            );
          })}
        </div>

        {/* Selector de Energia y Dificultad */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2">
              🔋 Batería de Energía ({energia}/5)
            </label>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setEnergia(lvl)}
                  className={`flex-1 rounded-lg py-2 text-xs font-bold border transition ${
                    energia === lvl
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-700 bg-slate-950 text-slate-400'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2">
              ⚡ Dificultad del Día ({dificultad}/5)
            </label>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDificultad(lvl)}
                  className={`flex-1 rounded-lg py-2 text-xs font-bold border transition ${
                    dificultad === lvl
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-950 text-slate-400'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Barrera obligatoria en minima / missed */}
        {requiresBarrier && (
          <div>
            <label className="block text-xs font-bold text-amber-300 mb-2">
              ¿Qué te frenó hoy?
            </label>
            <div className="space-y-2">
              {barriers.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBarreraId(b.id)}
                  className={`w-full flex items-center gap-3 rounded-xl border p-3 text-left text-xs transition ${
                    barreraId === b.id
                      ? 'border-lime-400 bg-lime-500/15 text-slate-100'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className="text-lg shrink-0">{b.icono}</span>
                  <div>
                    <div className="font-bold">{b.nombre}</div>
                    <div className="text-[11px] text-slate-400">{b.descripcion}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Nota rápida opcional
          </label>
          <input
            type="text"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            maxLength={240}
            placeholder="Ej. Salí tarde de trabajar pero hice 18 min igual"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
          />
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-lime-400 py-3.5 text-sm font-extrabold text-slate-950 hover:bg-lime-300 disabled:opacity-60"
        >
          {busy ? 'Guardando...' : 'Guardar'}
        </button>
      </form>

      {/* Resultado */}
      <div className="lg:col-span-5 space-y-4">
        {result?.offlineQueued ? (
          <div className="rounded-2xl border border-amber-400/50 bg-slate-900 p-5 space-y-2 shadow-xl animate-pop">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Guardado sin conexión
            </div>
            <p className="text-xs text-slate-300">
              Se enviará automáticamente cuando recuperes señal.
            </p>
          </div>
        ) : result ? (
          <div className="rounded-2xl border border-lime-500/40 bg-slate-900 p-5 space-y-4 shadow-xl animate-pop">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-lime-500/15 px-3 py-1 text-[11px] font-bold text-lime-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> ¡Registrado!
            </div>
            <h3 className="text-base font-extrabold text-white">{result.recommendation.title}</h3>

            <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 mb-1">
                <Info className="h-3.5 w-3.5" /> Idea para seguir
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{result.recommendation.rationale}</p>
            </div>

            {result.recommendation.intervention && (
              <div className="rounded-xl border border-slate-700 bg-slate-950/70 p-3.5 space-y-2">
                <p className="text-xs font-bold text-amber-300">
                  {result.recommendation.intervention.title}
                </p>
                {Array.isArray(result.recommendation.intervention.details) && (
                  <ul className="space-y-1 text-xs text-slate-300">
                    {result.recommendation.intervention.details.map((step, i) => (
                      <li key={i}>• {step}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {result.appliedInterventionId && (
              <div className="border-t border-slate-800 pt-3">
                <p className="text-xs font-bold text-slate-200 mb-2">
                  ¿Te ayudó esta recomendación?
                </p>
                {feedbackSent ? (
                  <p className="text-xs text-lime-300 font-semibold">
                    ¡Gracias! Calibramos tu perfil (peso actual: {feedbackSent.weight}).
                  </p>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleFeedback('si')}
                      className="flex-1 rounded-xl border border-lime-500/40 bg-lime-500/15 py-2 text-xs font-bold text-lime-200 hover:bg-lime-500/25"
                    >
                      Sí, sirvió
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleFeedback('parcial')}
                      className="flex-1 rounded-xl border border-amber-500/40 bg-amber-500/15 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                    >
                      A medias
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleFeedback('no')}
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-800 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700"
                    >
                      No sirvió
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-xs text-slate-400 space-y-2">
            <p className="font-bold text-slate-200 text-sm">Tu ajuste del día</p>
            <p>
              Contanos cómo salió y te damos una sugerencia simple para no cortar tu semana.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
