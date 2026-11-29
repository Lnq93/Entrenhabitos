import { useEffect, useRef, useState } from 'react';
import { X, Play, Pause, RotateCcw, CheckCircle2, Volume2, VolumeX } from 'lucide-react';
import { useWakeLock } from '../hooks/useWakeLock.js';
import { useAnimatedOpen } from '../hooks/useAnimatedOpen.js';

function playSoftBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 528;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Silencioso si el audio no esta permitido
  }
}

export function MinimaTimerModal({ open, day, onClose, onComplete }) {
  const durationMin = Math.max(5, Number(day?.minima?.duracionMin || 15));
  const totalSec = durationMin * 60;
  const [remainingSec, setRemainingSec] = useState(totalSec);
  const [running, setRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const finishedRef = useRef(false);
  const wakeLock = useWakeLock();
  const { rendered, backdropClass, sheetClass } = useAnimatedOpen(open, 200);

  useEffect(() => {
    if (open) {
      setRemainingSec(durationMin * 60);
      setRunning(false);
      finishedRef.current = false;
      wakeLock.request();
    } else {
      wakeLock.release();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, durationMin]);

  useEffect(() => {
    if (!open || !running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (!finishedRef.current) {
            finishedRef.current = true;
            if (soundOn) playSoftBeep();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, running, soundOn]);

  if (!rendered || !day) return null;

  const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secs = String(remainingSec % 60).padStart(2, '0');
  const progress = Math.max(0, Math.min(1, (totalSec - remainingSec) / totalSec));
  const radius = 64;
  const circ = 2 * Math.PI * radius;
  const elapsedMin = Math.max(1, Math.round((totalSec - remainingSec) / 60) || durationMin);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 ${backdropClass}`}
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md rounded-2xl border border-amber-400/40 bg-slate-900 p-5 space-y-5 shadow-2xl ${sheetClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Versión rápida · {durationMin} min
            </span>
            <h2 className="text-base font-extrabold text-white">{day.minima?.titulo || day.nombreSesion}</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              title={soundOn ? 'Silenciar aviso' : 'Activar aviso sonoro'}
            >
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Cerrar temporizador"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Anillo */}
        <div className="flex flex-col items-center">
          <div className="relative flex items-center justify-center" style={{ width: 156, height: 156 }}>
            <svg width={156} height={156} className="-rotate-90">
              <circle cx={78} cy={78} r={radius} stroke="#1e293b" strokeWidth={10} fill="transparent" />
              <circle
                cx={78}
                cy={78}
                r={radius}
                stroke="#f59e0b"
                strokeWidth={10}
                fill="transparent"
                strokeDasharray={`${circ * progress} ${circ}`}
                strokeLinecap="round"
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black tabular-nums text-white">
                {mins}:{secs}
              </span>
              <span className="text-[11px] text-slate-400">
                {remainingSec === 0 ? '¡Objetivo cumplido!' : running ? 'En marcha' : 'Listo'}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Pausar' : 'Iniciar'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setRemainingSec(totalSec);
              }}
              className="rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-slate-300 hover:text-white"
              title="Reiniciar"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Lista simple de ejercicios */}
        {Array.isArray(day.minima?.ejercicios) && day.minima.ejercicios.length > 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-1 text-xs text-slate-300">
            {day.minima.ejercicios.slice(0, 4).map((ex, idx) => (
              <p key={idx}>• {ex}</p>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => onComplete?.(elapsedMin)}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-lime-400 py-3 text-xs font-extrabold text-slate-950 hover:bg-lime-300"
        >
          <CheckCircle2 className="h-4 w-4" /> ¡Listo! Registrar sesión
        </button>
      </div>
    </div>
  );
}
