import { useEffect, useState } from 'react';
import {
  Zap,
  ArrowRight,
  UserPlus,
  LogIn,
  ShieldCheck,
  HelpCircle,
  Scale,
  RotateCcw,
  FileText,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  CheckCircle2,
  Palette
} from 'lucide-react';
import {
  forgotPassword,
  getWebAuthnLoginOptions,
  resetPassword,
  verifyEmail,
  verifyWebAuthnLogin
} from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { UI_THEMES } from '../data/themes.js';
import { AvatarDisplay } from './AvatarDisplay.jsx';
import { RiskBadge } from './RiskBadge.jsx';
import { isWebAuthnSupported, startPasskeyAuthentication } from '../utils/webauthnClient.js';

function passwordStrength(pwd = '') {
  if (!pwd) return null;
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score += 1;
  if (score <= 1) return { label: 'Débil', bar: 'bg-red-500 w-1/3' };
  if (score === 2) return { label: 'Media', bar: 'bg-amber-400 w-2/3' };
  return { label: 'Fuerte', bar: 'bg-lime-400 w-full' };
}

export function LoginView({ onOpenTrustCenter, theme = 'dark', onChangeTheme }) {
  const { demoAccounts, switchDemoAccount, login, register, applyAuthSession } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot' | 'reset'
  const [email, setEmail] = useState('coach@entrenhabitos.app');
  const [password, setPassword] = useState('entrenhabitos123');
  const [showPassword, setShowPassword] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [nombre, setNombre] = useState('');
  const [profesion, setProfesion] = useState('');
  const [edad, setEdad] = useState('');
  const [aceptoTerminos, setAceptoTerminos] = useState(false);
  const [aceptoDatosSensibles, setAceptoDatosSensibles] = useState(false);
  const [aceptoComunicaciones, setAceptoComunicaciones] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const rt = params.get('reset_token');
    const vt = params.get('verify_token');
    if (rt) {
      setResetToken(rt);
      setPassword('');
      setMode('reset');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (vt) {
      verifyEmail(vt)
        .then((res) => setNotice(res.message || 'Correo confirmado.'))
        .catch((err) => setError(err.message || 'Enlace expirado o inválido.'))
        .finally(() => window.history.replaceState({}, '', window.location.pathname));
    }
  }, []);

  const handleDemoClick = async (codigoExterno) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await switchDemoAccount(codigoExterno);
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión.');
    } finally {
      setBusy(false);
    }
  };

  const handleBiometricLogin = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { options } = await getWebAuthnLoginOptions(email);
      const response = await startPasskeyAuthentication(options);
      const authRes = await verifyWebAuthnLogin({ response, challenge: options.challenge });
      applyAuthSession(authRes);
    } catch (err) {
      setError(err.message || 'No se pudo ingresar con huella / Face ID.');
    } finally {
      setBusy(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (mode === 'login') {
        await login({ email, password });
      } else if (mode === 'register') {
        if (!aceptoTerminos || !aceptoDatosSensibles) {
          throw new Error('Aceptá los términos y el consentimiento de privacidad para crear tu cuenta.');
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
      } else if (mode === 'forgot') {
        const res = await forgotPassword(email);
        setNotice(res.message);
      } else if (mode === 'reset') {
        const res = await resetPassword({ token: resetToken, newPassword: password });
        setNotice(res.message);
        setPassword('');
        setMode('login');
      }
    } catch (err) {
      setError(err.message || 'No se pudo completar la operación.');
    } finally {
      setBusy(false);
    }
  };

  const strength = mode === 'register' || mode === 'reset' ? passwordStrength(password) : null;

  return (
    <div className="min-h-dvh px-4 pt-6 pb-20 md:px-8 md:py-10 flex flex-col items-center justify-center gap-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna Izquierda: Propuesta breve + Demo 1-clic */}
        <div className="lg:col-span-7 space-y-5 animate-fade-up">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-lime-500/30 bg-lime-500/10 px-3 py-1 text-xs font-semibold text-lime-300">
                <Zap className="h-3.5 w-3.5" />
                Entrenhábitos
              </div>
              {onChangeTheme && (
                <div className="inline-flex items-center gap-1 rounded-full border border-slate-800 bg-slate-950/70 px-2 py-1" title="Probar paletas de color">
                  <Palette className="h-3.5 w-3.5 text-slate-400 mr-0.5" />
                  {UI_THEMES.map((t) => {
                    const active = theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={(e) => onChangeTheme(t.id, e)}
                        title={`${t.name}: ${t.tagline}`}
                        aria-label={`Tema ${t.name}`}
                        className={`h-4 w-4 rounded-full border transition ${
                          active ? 'scale-125 border-white ring-2 ring-lime-400/60' : 'border-white/30 opacity-80 hover:opacity-100'
                        }`}
                        style={{
                          background: `linear-gradient(135deg, ${t.swatches[0]} 45%, ${t.swatches[2]} 55%)`
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Sostené tu hábito sin culpa
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Plan completo para los días buenos, plan corto para los días difíciles y seguimiento 1-a-1 con tu coach.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-100">Probar en 1 clic</h2>
                <p className="text-xs text-slate-400">Elegí un perfil para recorrer la app.</p>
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
                  className={`group flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                    acc.rol === 'COACH'
                      ? 'sm:col-span-2 border-cyan-500/40 bg-cyan-950/25 hover:border-cyan-400'
                      : 'border-slate-700/80 bg-slate-800/60 hover:border-lime-400/60'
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
                        <span className="font-bold text-sm text-slate-100 truncate">{acc.nombre}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            acc.rol === 'COACH'
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'bg-lime-500/15 text-lime-300'
                          }`}
                        >
                          {acc.rol === 'COACH' ? 'Coach' : 'Alumno'}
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
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-lime-400" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Login, Registro, Recupero */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/95 p-6 shadow-xl animate-fade-up">
          {(mode === 'login' || mode === 'register') && (
            <div className="flex rounded-xl bg-slate-800/80 p-1 mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setNotice('');
                }}
                className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold ${
                  mode === 'login' ? 'bg-lime-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" /> Ingresar
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setEmail('');
                  setPassword('');
                  setError('');
                  setNotice('');
                }}
                className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold ${
                  mode === 'register' ? 'bg-lime-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" /> Crear cuenta
              </button>
            </div>
          )}

          {(mode === 'forgot' || mode === 'reset') && (
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <KeyRound className="h-4 w-4 text-lime-400" />
                {mode === 'forgot' ? 'Recuperar contraseña' : 'Nueva contraseña'}
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className="text-xs font-semibold text-cyan-300 hover:underline"
              >
                Volver
              </button>
            </div>
          )}

          {notice && (
            <div className="mb-4 rounded-xl border border-lime-500/40 bg-lime-500/10 px-3.5 py-2.5 text-xs text-lime-200 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre</label>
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
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Ocupación</label>
                    <input
                      type="text"
                      value={profesion}
                      onChange={(e) => setProfesion(e.target.value)}
                      placeholder="Opcional"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Correo</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                />
              </div>
            )}

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-300">
                    {mode === 'reset' ? 'Nueva contraseña' : 'Contraseña'}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError('');
                        setNotice('');
                      }}
                      className="text-[11px] font-semibold text-cyan-300 hover:underline"
                    >
                      ¿Olvidaste tu clave?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'register' || mode === 'reset' ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'login' ? '••••••••' : 'Mínimo 8 caracteres'}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-3.5 pr-10 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {strength && (
                  <div className="mt-1.5 space-y-1">
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className={`h-full transition-all ${strength.bar}`} />
                    </div>
                    <p className="text-[10px] text-slate-400">Seguridad: {strength.label}</p>
                  </div>
                )}
              </div>
            )}

            {mode === 'register' && (
              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-[11px] text-slate-300">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={aceptoTerminos}
                    onChange={(e) => setAceptoTerminos(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-lime-400 shrink-0"
                  />
                  <span>
                    Acepto los{' '}
                    <button
                      type="button"
                      onClick={() => onOpenTrustCenter?.('terminos')}
                      className="text-cyan-300 underline font-semibold"
                    >
                      Términos y apto físico
                    </button>
                    .
                  </span>
                </label>

                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={aceptoDatosSensibles}
                    onChange={(e) => setAceptoDatosSensibles(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-lime-400 shrink-0"
                  />
                  <span>
                    Autorizo el uso de mis datos según la{' '}
                    <button
                      type="button"
                      onClick={() => onOpenTrustCenter?.('privacidad')}
                      className="text-lime-300 underline font-semibold"
                    >
                      Política de Privacidad
                    </button>{' '}
                    (Ley 25.326).
                  </span>
                </label>

                <label className="flex items-start gap-2 cursor-pointer text-slate-400">
                  <input
                    type="checkbox"
                    checked={aceptoComunicaciones}
                    onChange={(e) => setAceptoComunicaciones(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-cyan-400 shrink-0"
                  />
                  <span>Recibir recordatorios opcionales.</span>
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-lime-400 py-3 text-sm font-extrabold text-slate-950 hover:bg-lime-300 disabled:opacity-60"
            >
              {busy
                ? 'Conectando...'
                : mode === 'login'
                  ? 'Entrar'
                  : mode === 'register'
                    ? 'Crear cuenta'
                    : mode === 'forgot'
                      ? 'Enviar enlace'
                      : 'Guardar nueva clave'}
            </button>

            {mode === 'login' && isWebAuthnSupported() && (
              <button
                type="button"
                disabled={busy}
                onClick={handleBiometricLogin}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 py-2.5 text-xs font-bold text-slate-200 hover:border-cyan-400"
              >
                <Fingerprint className="h-4 w-4 text-cyan-400" /> Ingresar con huella / Face ID
              </button>
            )}
          </form>
        </div>
      </div>

      <footer className="w-full max-w-5xl rounded-2xl border border-slate-800/90 bg-slate-900/75 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <span className="text-[11px] text-center sm:text-left">
          Argentina · Ley 25.326 y Ley 24.240
        </span>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('privacidad')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-cyan-400"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" /> Privacidad
          </button>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('terminos')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-cyan-400"
          >
            <FileText className="h-3.5 w-3.5 text-slate-300" /> Términos
          </button>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('faq')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-lime-400"
          >
            <HelpCircle className="h-3.5 w-3.5 text-lime-400" /> Ayuda
          </button>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('arco')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-lime-400"
          >
            <Scale className="h-3.5 w-3.5 text-lime-300" /> Mis Datos
          </button>
          <button
            type="button"
            onClick={() => onOpenTrustCenter?.('arrepentimiento')}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Arrepentimiento
          </button>
        </div>
      </footer>
    </div>
  );
}
