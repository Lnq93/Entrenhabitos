import { useState } from 'react';
import { X, ArrowRightLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useAnimatedOpen } from '../hooks/useAnimatedOpen.js';
import { AvatarDisplay } from './AvatarDisplay.jsx';
import { RiskBadge } from './RiskBadge.jsx';

export function DemoSwitcherModal({ open, onClose }) {
  const { demoAccounts, user, switchDemoAccount } = useAuth();
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const { rendered, backdropClass, sheetClass } = useAnimatedOpen(open, 200);

  if (!rendered) return null;

  const handleSelect = async (codigoExterno) => {
    setBusyId(codigoExterno);
    setError('');
    try {
      await switchDemoAccount(codigoExterno);
      onClose();
    } catch (err) {
      setError(err.message || 'No se pudo cambiar de perfil');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center md:p-4 ${backdropClass}`}
      onClick={onClose}
    >
      <div
        className={`w-full max-w-lg rounded-t-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl md:rounded-2xl safe-bottom ${sheetClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-lime-400" />
            <h2 className="text-base font-bold text-slate-50">Cambiar Perfil Demo en Vivo</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Cerrar selector"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-xs text-slate-400">
          Cambiá entre la Vista del Coach y los 4 alumnos para probar intervenciones en tiempo real.
        </p>

        {error && (
          <div className="mb-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="space-y-2 max-h-[60dvh] overflow-y-auto pr-1">
          {demoAccounts.map((acc) => {
            const isActive = user?.codigoExterno === acc.codigoExterno;
            return (
              <button
                key={acc.codigoExterno}
                type="button"
                disabled={busyId !== ''}
                onClick={() => handleSelect(acc.codigoExterno)}
                className={`group w-full flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                  isActive
                    ? 'border-lime-400/60 bg-lime-500/10'
                    : 'border-slate-700/80 bg-slate-800/60 hover:border-slate-500 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarDisplay
                    avatarUrl={acc.avatarUrl}
                    avatar={acc.avatar}
                    nombre={acc.nombre}
                    size="md"
                    interactive
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold text-sm text-slate-100">{acc.nombre}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          acc.rol === 'COACH'
                            ? 'bg-cyan-500/20 text-cyan-300'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {acc.rol}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-400">{acc.arquetipoNombre || acc.profesion}</p>
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-2">
                  {acc.rol === 'ALUMNO' && acc.alertaRiesgo && (
                    <RiskBadge risk={acc.alertaRiesgo} compact />
                  )}
                  {isActive && <ShieldCheck className="h-4 w-4 text-lime-400" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
