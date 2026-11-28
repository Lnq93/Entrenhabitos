import { useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, CheckCircle2 } from 'lucide-react';

export function OnboardingView({ catalogs, onCompleteOnboarding, onGoToPlan }) {
  const questions = catalogs?.preguntasOnboarding || [];
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (result) {
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-lime-500/40 bg-slate-900 p-6 space-y-4 shadow-xl animate-fade-up">
        <div className="inline-flex items-center gap-2 rounded-full bg-lime-500/15 px-3 py-1 text-xs font-bold text-lime-300">
          <CheckCircle2 className="h-4 w-4" /> Diagnóstico Completado
        </div>
        <h2 className="text-xl font-extrabold text-white">
          Arquetipo: {result.arquetipo}
        </h2>
        <p className="text-sm text-slate-200 leading-relaxed">{result.hipotesis}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5">
            <span className="text-slate-400">Frecuencia Sostenible</span>
            <p className="text-base font-extrabold text-lime-300 mt-0.5">
              {result.frecuenciaRecomendada} días / semana
            </p>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5">
            <span className="text-slate-400">Estrategia Clave</span>
            <p className="text-xs font-semibold text-cyan-200 mt-1">{result.keyStrategy}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onGoToPlan}
          className="w-full rounded-xl bg-lime-400 py-3 text-sm font-extrabold text-slate-950 hover:bg-lime-300 transition"
        >
          Ver Mi Plan Dual y Anclajes Horarios
        </button>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
        Cargando cuestionario...
      </div>
    );
  }

  const currentQ = questions[step];
  const progress = Math.round(((step + 1) / questions.length) * 100);
  const selectedValue = answers[currentQ.id] || '';

  const handleSelectOption = (val) => {
    setAnswers((prev) => ({ ...prev, [currentQ.id]: val }));
    setError('');
  };

  const handleFinish = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await onCompleteOnboarding(answers);
      setResult(res.diagnosis);
    } catch (err) {
      setError(err.message || 'No se pudo completar el diagnóstico');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto rounded-2xl border border-slate-800 bg-slate-900/90 p-5 md:p-6 space-y-5 shadow-xl animate-fade-up">
      <div className="flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 font-bold text-lime-400">
          <Sparkles className="h-4 w-4" /> Pregunta {step + 1} de {questions.length}
        </span>
        <span className="text-slate-400 font-semibold">{progress}%</span>
      </div>

      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-lime-400 transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <h2 className="text-base md:text-lg font-extrabold text-white">{currentQ.title}</h2>

      <div className="space-y-2.5">
        {currentQ.options.map((opt) => {
          const active = selectedValue === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => handleSelectOption(opt.value)}
              className={`w-full rounded-xl border p-3.5 text-left text-xs md:text-sm transition ${
                active
                  ? 'border-lime-400 bg-lime-500/15 text-white font-semibold'
                  : 'border-slate-700/80 bg-slate-950/60 text-slate-300 hover:border-slate-500'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          disabled={step === 0 || busy}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" /> Anterior
        </button>

        {step < questions.length - 1 ? (
          <button
            type="button"
            disabled={!selectedValue}
            onClick={() => setStep((s) => s + 1)}
            className="inline-flex items-center gap-1 rounded-xl bg-lime-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 disabled:opacity-40"
          >
            Siguiente <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={!selectedValue || busy}
            onClick={handleFinish}
            className="inline-flex items-center gap-1.5 rounded-xl bg-lime-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 disabled:opacity-40"
          >
            {busy ? 'Generando Plan...' : 'Generar Mi Sistema Adaptativo'}
          </button>
        )}
      </div>
    </div>
  );
}
