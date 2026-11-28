import { useState } from 'react';
import { Zap, Shield, Sparkles, ArrowRight, UserPlus, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { RiskBadge } from './RiskBadge.jsx';

export function LoginView() {
  const { demoAccounts, health, switchDemoAccount, login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('coach@entrenhabitos.app');
  const [password, setPassword] = useState('entrenhabitos123');
  const [nombre, setNombre] = useState('');
  const [profesion, setProfesion] = useState('');
  const [edad, setEdad] = useState('');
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
        await register({
          nombre,
          email,
          password,
          edad: edad ? Number(edad) : null,
          profesion: profesion || null
        });
      }
    } catch (err) {
      setError(err.message || 'Error de autenticacion');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh px-4 py-6 md:px-8 md:py-10 flex items-center justify-center">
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
                minLength={mode === 'register' ? 6 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : '••••••••'}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
              />
            </div>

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
    </div>
  );
}
