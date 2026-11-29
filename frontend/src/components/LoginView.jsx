import { useState } from 'react';
import { Zap, Shield, Sparkles, ArrowRight, UserPlus, LogIn, ShieldCheck, HelpCircle, Scale, RotateCcw, FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { RiskBadge } from './RiskBadge.jsx';

export function LoginView({ onOpenTrustCenter }) {
  const { demoAccounts, health, switchDemoAccount, login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('coach@entrenhabitos.app');
  const [password, setPassword] = useState('entrenhabitos123');
  const [nombre, setNombre] = useState('');
  const [profesion, setProfesion] = useState('');
  const [edad, setEdad] = useState('');
  const [aceptoTerminos, setAceptoTerminos] = useState(false);
  const [aceptoDatosSensibles, setAceptoDatosSensibles] = useState(false);
  const [aceptoComunicaciones, setAceptoComunicaciones] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleDemoClick = async (codigoExterno) => {
    setBusy(true);
    setError('');
    try {
      await switchDemoAccount(codigoExterno);
    } catch (err) {
      setError(err.message || 'No se pudo iniciar la sesion demo');
    } finally {
      setBusy(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        if (!aceptoTerminos || !aceptoDatosSensibles) {
          throw new Error(
            'Debés aceptar los Términos y otorgar tu consentimiento para Datos Sensibles (Ley N° 25.326) antes de crear la cuenta.'
          );
        }
        await register({
          nombre,
          email,
          password,
          edad: edad ? Number(edad) : null,
          profesion: profesion || null,
          aceptoTerminos,
          aceptoDatosSensibles,
          aceptoComunicaciones
        });
      }
    } catch (err) {
      setError(err.message || 'Error de autenticacion');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh px-4 pt-6 pb-20 md:px-8 md:py-10 flex flex-col items-center justify-center gap-6">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna Izquierda: Propuesta de Valor + Acceso Demo 1-Clic */}
        <div className="lg:col-span-7 space-y-5 animate-fade-up">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-500/30 bg-lime-500/10 px-3 py-1 text-xs font-semibold text-lime-300 mb-3">
              <Zap className="h-3.5 w-3.5" />
              Plataforma Web Adaptativa + PWA • Sin APK
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              ENTRENHÁBITOS
            </h1>
            <p className="mt-2 text-sm md:text-base text-slate-300">
              Sistema adaptativo de adherencia al gimnasio: <span className="text-lime-300 font-medium">Plan Dual (Ideal vs. Mínima)</span>, anclajes horarios anti-fricción y seguimiento profesional 1-a-1 en tiempo real.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800/80 px-2.5 py-1.5">
                <Shield className="h-3.5 w-3.5 text-cyan-400" />
                API Node.js + PostgreSQL ({health?.dbEngine || 'conectado'})
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800/80 px-2.5 py-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Móvil (Zona del Pulgar) + Escritorio Coach
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-base font-bold text-slate-100">Acceso Rápido Demo (1 Clic)</h2>
                <p className="text-xs text-slate-400">
                  Probá la vista del Coach y los 4 perfiles de alumnos sin fricción.
                </p>
              </div>
              <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-mono text-slate-300">
                Clave: entrenhabitos123
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.codigoExterno}
                  type="button"
                  disabled={busy}
                  onClick={() => handleDemoClick(acc.codigoExterno)}
                  className={`group flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                    acc.rol === 'COACH'
                      ? 'sm:col-span-2 border-cyan-500/40 bg-cyan-950/25 hover:border-cyan-400 hover:bg-cyan-950/40'
                      : 'border-slate-700/80 bg-slate-800/60 hover:border-lime-400/60 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl shrink-0">{acc.avatar || '👤'}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-100 truncate">{acc.nombre}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            acc.rol === 'COACH'
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'bg-lime-500/15 text-lime-300'
                          }`}
                        >
                          {acc.rol}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 truncate">
                        {acc.arquetipoNombre || acc.profesion}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {acc.rol === 'ALUMNO' && acc.alertaRiesgo && (
                      <RiskBadge risk={acc.alertaRiesgo} compact />
                    )}
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-lime-400 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Login Clásico y Registro */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/95 p-6 shadow-xl animate-fade-up">
          <div className="flex rounded-xl bg-slate-800/80 p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                mode === 'login' ? 'bg-lime-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" /> Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setEmail('');
                setPassword('');
                setError('');
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                mode === 'register' ? 'bg-lime-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" /> Nuevo Alumno
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Nombre y Apellido
                  </label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Valentina Cruz"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Edad</label>
                    <input
                      type="number"
                      min={14}
                      max={100}
                      value={edad}
                      onChange={(e) => setEdad(e.target.value)}
                      placeholder="29"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Profesión</label>
                    <input
                      type="text"
                      value={profesion}
                      onChange={(e) => setProfesion(e.target.value)}
                      placeholder="Diseñadora"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Correo electrónico</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Contraseña</label>
              <input
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Mínimo 8 caracteres' : '••••••••'}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
              />
            </div>

            {mode === 'register' && (
              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-[11px] text-slate-300">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={aceptoTerminos}
                    onChange={(e) => setAceptoTerminos(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-lime-400 shrink-0"
                  />
                  <span>
                    Acepto los{' '}
                    <button
                      type="button"
                      onClick={() => onOpenTrustCenter?.('terminos')}
                      className="text-cyan-300 underline hover:text-cyan-200 font-semibold"
                    >
                      Términos, Condiciones y Deslinde Médico
                    </button>{' '}
                    y declaro contar con certificado de aptitud física vigente.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={aceptoDatosSensibles}
                    onChange={(e) => setAceptoDatosSensibles(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-lime-400 shrink-0"
                  />
                  <span>
                    Otorgo consentimiento expreso (Art. 7 y 12 Ley 25.326) según la{' '}
                    <button
                      type="button"
                      onClick={() => onOpenTrustCenter?.('privacidad')}
                      className="text-lime-300 underline hover:text-lime-200 font-semibold"
                    >
                      Política de Privacidad
                    </button>{' '}
                    para mis datos de hábito y alojamiento cloud en Brasil / EE. UU.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer text-slate-400">
                  <input
                    type="checkbox"
                    checked={aceptoComunicaciones}
                    onChange={(e) => setAceptoComunicaciones(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-cyan-400 shrink-0"
                  />
                  <span>Deseo recibir recordatorios de hábito (opcional; revocable por Oposición ARCO).</span>
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-lime-400 py-3 text-sm font-extrabold text-slate-950 hover:bg-lime-300 active:scale-[0.99] transition disabled:opacity-60"
            >
              {busy
                ? 'Conectando...'
                : mode === 'login'
                  ? 'Entrar con Credenciales'
                  : 'Crear Cuenta y Hacer Diagnóstico'}
            </button>
          </form>
        </div>
      </div>

      {/* Footer Legal Publico (Accesible sin Login - Argentina) */}
      <footer className="w-full max-w-6xl rounded-2xl border border-slate-800/90 bg-slate-900/75 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <span className="text-[11px] text-slate-400 text-center sm:text-left">
          Cumplimiento República Argentina · Ley N° 25.326 (AAIP) · Ley N° 24.240
        </span>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('privacidad')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-cyan-400"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" /> Privacidad B2C / B2B
          </button>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('terminos')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-cyan-400"
          >
            <FileText className="h-3.5 w-3.5 text-slate-300" /> Términos y Apto
          </button>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('faq')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-lime-400"
          >
            <HelpCircle className="h-3.5 w-3.5 text-lime-400" /> Preguntas Frecuentes
          </button>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('arco')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-lime-400"
          >
            <Scale className="h-3.5 w-3.5 text-lime-300" /> Derechos ARCO
          </button>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('arrepentimiento')}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Botón de Arrepentimiento
          </button>
        </div>
      </footer>
    </div>
  );
}
