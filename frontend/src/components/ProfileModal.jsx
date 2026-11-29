import { useCallback, useEffect, useState } from 'react';
import {
  X,
  User,
  KeyRound,
  Sliders,
  Camera,
  Trash2,
  Fingerprint,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Bell,
  BellOff,
  Download,
  RefreshCw,
  CheckCircle2,
  MailCheck,
  Sparkles,
  ImagePlus
} from 'lucide-react';
import {
  changeMyPassword,
  deleteWebAuthnCredential,
  getPushStatus,
  getVapidPublicKey,
  getWebAuthnRegisterOptions,
  listWebAuthnCredentials,
  logoutAllSessions,
  resendVerification,
  subscribePush,
  unsubscribePush,
  updateMyProfile,
  verifyWebAuthnRegister
} from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  DICEBEAR_STYLES,
  INCLUSIVE_AVATARS,
  createCustomDiceBearPreset
} from '../data/avatars.js';
import { UI_THEMES } from '../data/themes.js';
import { AvatarDisplay, PresetAvatarSvg } from './AvatarDisplay.jsx';
import { compressProfileImage } from '../utils/imageCompress.js';
import { isWebAuthnSupported, startPasskeyRegistration } from '../utils/webauthnClient.js';
import { isPushSupported, subscribeBrowserPush, unsubscribeBrowserPush } from '../utils/pushClient.js';
import { usePwaInstall } from '../hooks/usePwaInstall.js';
import { useAnimatedOpen } from '../hooks/useAnimatedOpen.js';

function passwordStrengthLabel(pwd = '') {
  if (!pwd) return null;
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (pwd.length >= 12) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score += 1;
  if (score <= 1) return { label: 'Débil', color: 'bg-red-500 w-1/3' };
  if (score <= 2) return { label: 'Media', color: 'bg-amber-400 w-2/3' };
  return { label: 'Fuerte', color: 'bg-lime-400 w-full' };
}

export function ProfileModal({
  open,
  onClose,
  theme,
  onChangeTheme,
  appVersion,
  onCheckUpdates
}) {
  const { user, updateLocalSession } = useAuth();
  const pwaInstall = usePwaInstall();

  const [tab, setTab] = useState('perfil');
  const [nombre, setNombre] = useState('');
  const [edad, setEdad] = useState('');
  const [profesion, setProfesion] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [greetKey, setGreetKey] = useState(1);
  const [profileBusy, setProfileBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const { rendered, backdropClass, sheetClass } = useAnimatedOpen(open, 200);

  // Cuenta / clave / biometria
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [pwdBusy, setPwdBusy] = useState(false);
  const [credentials, setCredentials] = useState([]);
  const [bioBusy, setBioBusy] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);

  // App / Push / Update
  const [pushStatus, setPushStatus] = useState({ enabled: false, subscribedCount: 0 });
  const [pushBusy, setPushBusy] = useState(false);
  const [updateMsg, setUpdateMsg] = useState('');

  useEffect(() => {
    if (open && user) {
      setNombre(user.nombre || '');
      setEdad(user.edad !== null && user.edad !== undefined ? String(user.edad) : '');
      setProfesion(user.profesion || '');
      setAvatarUrl(user.avatarUrl || null);
      setFeedback({ type: '', text: '' });
    }
  }, [open, user]);

  const loadDeviceExtras = useCallback(async () => {
    if (!open || !user) return;
    try {
      const [credsRes, pushRes] = await Promise.allSettled([
        listWebAuthnCredentials(),
        getPushStatus()
      ]);
      if (credsRes.status === 'fulfilled') setCredentials(credsRes.value.credentials || []);
      if (pushRes.status === 'fulfilled') setPushStatus(pushRes.value);
    } catch {
      // Ignorar fallos opcionales
    }
  }, [open, user]);

  useEffect(() => {
    loadDeviceExtras();
  }, [loadDeviceExtras]);

  if (!rendered || !user) return null;

  const strength = passwordStrengthLabel(pwdForm.newPassword);

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback({ type: '', text: '' });
    try {
      const webpDataUrl = await compressProfileImage(file, 200);
      setAvatarUrl(webpDataUrl);
      setGreetKey((k) => k + 1);
      setFeedback({ type: 'ok', text: 'Foto lista. Tocá "Guardar perfil" para aplicarla.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo procesar la foto.' });
    }
  };

  const handleDiceBearRoll = (styleKey) => {
    const token = createCustomDiceBearPreset(styleKey);
    setAvatarUrl(token);
    setGreetKey((k) => k + 1);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await updateMyProfile({
        nombre: nombre.trim(),
        edad: edad ? Number(edad) : null,
        profesion: profesion.trim() || null,
        avatarUrl
      });
      updateLocalSession({ user: res.user });
      setFeedback({ type: 'ok', text: 'Perfil guardado.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo guardar el perfil.' });
    } finally {
      setProfileBusy(false);
    }
  };

  const handleThemeSelect = async (nextTheme, sourceEvent = null) => {
    onChangeTheme?.(nextTheme, sourceEvent);
    try {
      const res = await updateMyProfile({ temaUi: nextTheme });
      updateLocalSession({ user: res.user });
    } catch {
      // Tema ya aplicado localmente
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirm) {
      setFeedback({ type: 'error', text: 'Las contraseñas nuevas no coinciden.' });
      return;
    }
    setPwdBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await changeMyPassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword
      });
      updateLocalSession({ token: res.token, user: res.user });
      setPwdForm({ currentPassword: '', newPassword: '', confirm: '' });
      setFeedback({ type: 'ok', text: 'Clave cambiada y otras sesiones cerradas.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo cambiar la clave.' });
    } finally {
      setPwdBusy(false);
    }
  };

  const handleLogoutOthers = async () => {
    setPwdBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await logoutAllSessions(true);
      updateLocalSession({ token: res.token, user: res.user });
      setFeedback({ type: 'ok', text: 'Se cerraron tus sesiones en otros dispositivos.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudieron cerrar las sesiones.' });
    } finally {
      setPwdBusy(false);
    }
  };

  const handleResendVerify = async () => {
    setVerifyBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await resendVerification();
      setFeedback({ type: 'ok', text: res.message });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo enviar el correo.' });
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleRegisterBiometric = async () => {
    setBioBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      const { options } = await getWebAuthnRegisterOptions();
      const attestation = await startPasskeyRegistration(options);
      const label = /Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Este teléfono' : 'Este equipo';
      await verifyWebAuthnRegister({ response: attestation, nombreDispositivo: label });
      await loadDeviceExtras();
      setFeedback({ type: 'ok', text: 'Ingreso con huella / Face ID activado.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo activar la biometría.' });
    } finally {
      setBioBusy(false);
    }
  };

  const handleDeleteCredential = async (id) => {
    setBioBusy(true);
    try {
      await deleteWebAuthnCredential(id);
      await loadDeviceExtras();
      setFeedback({ type: 'ok', text: 'Dispositivo eliminado.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo quitar.' });
    } finally {
      setBioBusy(false);
    }
  };

  const handleTogglePush = async () => {
    setPushBusy(true);
    setFeedback({ type: '', text: '' });
    try {
      if (pushStatus.subscribedCount > 0) {
        const endpoint = await unsubscribeBrowserPush();
        await unsubscribePush(endpoint);
        await loadDeviceExtras();
        setFeedback({ type: 'ok', text: 'Recordatorios desactivados.' });
      } else {
        const keyRes = await getVapidPublicKey();
        if (!keyRes.enabled || !keyRes.publicKey) {
          setFeedback({
            type: 'error',
            text: 'Las alertas push se habilitarán cuando activemos las llaves del servidor.'
          });
          return;
        }
        const sub = await subscribeBrowserPush(keyRes.publicKey);
        await subscribePush(sub);
        await loadDeviceExtras();
        setFeedback({ type: 'ok', text: 'Recordatorios activados en este dispositivo.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'No se pudo actualizar notificaciones.' });
    } finally {
      setPushBusy(false);
    }
  };

  const handleManualUpdateCheck = async () => {
    setUpdateMsg('Buscando mejoras...');
    const res = await onCheckUpdates?.({ ignoreDeferred: true });
    if (res?.hasUpdate) {
      setUpdateMsg('¡Hay una versión nueva! Tocá "Actualizar" arriba.');
    } else if (res?.checked) {
      setUpdateMsg('Tenés la versión más reciente.');
    } else {
      setUpdateMsg('Disponible en la app publicada.');
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm md:p-4 ${backdropClass}`}
      onClick={onClose}
    >
      <div
        className={`w-full max-w-xl max-h-[90dvh] flex flex-col rounded-t-2xl md:rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl safe-bottom ${sheetClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera simple */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <AvatarDisplay
              avatarUrl={avatarUrl}
              avatar={user.avatar}
              nombre={user.nombre}
              size="md"
              interactive
              showFlexSalute
              greetKey={greetKey}
            />
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-white truncate">{user.nombre}</h2>
              <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar perfil"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3 tabs limpias */}
        <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-950/60 px-3 pt-2 gap-1">
          {[
            { id: 'perfil', label: 'Perfil', icon: User },
            { id: 'cuenta', label: 'Cuenta', icon: KeyRound },
            { id: 'app', label: 'App', icon: Sliders }
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setFeedback({ type: '', text: '' });
                }}
                className={`flex items-center justify-center gap-1.5 rounded-t-xl py-2.5 text-xs font-bold border-b-2 ${
                  active
                    ? 'border-lime-400 text-lime-300 bg-slate-900'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {feedback.text && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 ${
                feedback.type === 'ok'
                  ? 'border-lime-500/40 bg-lime-500/10 text-lime-200'
                  : 'border-red-500/40 bg-red-500/10 text-red-300'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          )}

          {tab === 'perfil' && (
            <form key="tab-perfil" onSubmit={handleSaveProfile} className="space-y-4 animate-tab-next">
              {/* Foto + Selfie + Saludo */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setGreetKey((k) => k + 1)}
                    className="rounded-full focus:outline-none"
                    title="Tocá para repetir saludo fitness"
                  >
                    <AvatarDisplay
                      avatarUrl={avatarUrl}
                      avatar={user.avatar}
                      nombre={nombre}
                      size="lg"
                      interactive
                      showFlexSalute
                      greetKey={greetKey}
                    />
                  </button>
                  <div>
                    <p className="text-xs font-bold text-white">Tu avatar o foto</p>
                    <p className="text-[11px] text-slate-400">Tocá tu avatar para verlo saludar o subí una foto.</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <label className="cursor-pointer inline-flex items-center gap-1 rounded-xl bg-slate-800 border border-slate-700 px-2.5 py-2 text-xs font-bold text-slate-100 hover:border-lime-400">
                    <Camera className="h-3.5 w-3.5 text-lime-400" />
                    Selfie
                    <input
                      type="file"
                      accept="image/*"
                      capture="user"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                  </label>
                  <label className="cursor-pointer inline-flex items-center gap-1 rounded-xl bg-slate-800 border border-slate-700 px-2.5 py-2 text-xs font-bold text-slate-100 hover:border-cyan-400">
                    <ImagePlus className="h-3.5 w-3.5 text-cyan-400" />
                    Galería
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                  </label>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setAvatarUrl(null)}
                      className="rounded-xl border border-slate-700 p-2 text-slate-400 hover:text-red-300"
                      title="Quitar imagen"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Generador instantaneo DiceBear + Grilla 20 avatares inclusivos */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-300">Avatares inclusivos DiceBear</p>
                  <div className="flex flex-wrap gap-1">
                    {Object.values(DICEBEAR_STYLES).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handleDiceBearRoll(st.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[10px] font-bold text-slate-200 hover:border-lime-400"
                        title={`Crear avatar aleatorio estilo ${st.label}`}
                      >
                        <Sparkles className="h-2.5 w-2.5 text-lime-400" />
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                  {INCLUSIVE_AVATARS.map((item) => {
                    const value = `preset:${item.id}`;
                    const selected = avatarUrl === value;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setAvatarUrl(value);
                          setGreetKey((k) => k + 1);
                        }}
                        title={item.label}
                        className={`rounded-xl p-1 border transition duration-150 ${
                          selected
                            ? 'border-lime-400 bg-lime-400/15 scale-105 shadow-md'
                            : 'border-slate-800 bg-slate-950/60 hover:border-slate-600 hover:scale-105'
                        }`}
                      >
                        <PresetAvatarSvg preset={item} className="w-full h-auto rounded-lg" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Datos basicos */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-slate-400 mb-1">Nombre</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Edad</label>
                  <input
                    type="number"
                    min={14}
                    max={110}
                    value={edad}
                    onChange={(e) => setEdad(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                  />
                </div>
              </div>

              <div className="text-xs">
                <label className="block text-slate-400 mb-1">Actividad / Ocupación</label>
                <input
                  type="text"
                  value={profesion}
                  onChange={(e) => setProfesion(e.target.value)}
                  placeholder="Ej. Diseño, oficina, docente..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                />
              </div>

              <button
                type="submit"
                disabled={profileBusy}
                className="w-full rounded-xl bg-lime-400 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-lime-300 disabled:opacity-60"
              >
                {profileBusy ? 'Guardando...' : 'Guardar perfil'}
              </button>
            </form>
          )}

          {tab === 'cuenta' && (
            <div key="tab-cuenta" className="space-y-4 animate-tab-next">
              {/* Verificacion de correo */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <MailCheck className={`h-4 w-4 shrink-0 ${user.emailVerificado ? 'text-lime-400' : 'text-amber-400'}`} />
                  <div>
                    <p className="font-bold text-white">
                      {user.emailVerificado ? 'Correo confirmado' : 'Correo sin confirmar'}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                  </div>
                </div>
                {!user.emailVerificado && (
                  <button
                    type="button"
                    disabled={verifyBusy}
                    onClick={handleResendVerify}
                    className="shrink-0 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-[11px] font-bold text-slate-200 hover:border-lime-400"
                  >
                    {verifyBusy ? '...' : 'Enviar enlace'}
                  </button>
                )}
              </div>

              {/* Biometria WebAuthn */}
              {isWebAuthnSupported() && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Fingerprint className="h-4 w-4 text-cyan-400" />
                      <div>
                        <p className="font-bold text-white">Huella / Face ID</p>
                        <p className="text-[11px] text-slate-400">Entrá en 1 toque desde este dispositivo.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={bioBusy}
                      onClick={handleRegisterBiometric}
                      className="rounded-lg bg-cyan-500 px-3 py-1.5 text-[11px] font-extrabold text-slate-950 hover:bg-cyan-400"
                    >
                      {bioBusy ? '...' : 'Activar'}
                    </button>
                  </div>

                  {credentials.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-800">
                      {credentials.map((c) => (
                        <div key={c.id} className="flex items-center justify-between text-[11px] text-slate-300">
                          <span>✓ {c.nombreDispositivo}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteCredential(c.id)}
                            className="text-red-300 hover:underline"
                          >
                            Quitar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Cambiar clave */}
              <form onSubmit={handleChangePassword} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-white">Cambiar contraseña</p>
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                  >
                    {showPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {showPwd ? 'Ocultar' : 'Ver'}
                  </button>
                </div>

                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  placeholder="Contraseña actual"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
                />
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  minLength={user.rol === 'ADMIN' ? 10 : 8}
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="Nueva contraseña (mín. 8 caracteres)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
                />
                {strength && (
                  <div className="space-y-1">
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className={`h-full transition-all ${strength.color}`} />
                    </div>
                    <p className="text-[10px] text-slate-400">Seguridad: {strength.label}</p>
                  </div>
                )}
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={pwdForm.confirm}
                  onChange={(e) => setPwdForm((p) => ({ ...p, confirm: e.target.value }))}
                  placeholder="Repetir nueva contraseña"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={pwdBusy}
                    className="flex-1 rounded-xl bg-lime-400 py-2 text-xs font-extrabold text-slate-950 hover:bg-lime-300"
                  >
                    {pwdBusy ? 'Guardando...' : 'Actualizar clave'}
                  </button>
                  <button
                    type="button"
                    disabled={pwdBusy}
                    onClick={handleLogoutOthers}
                    className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-[11px] font-semibold text-slate-200 hover:border-red-400/50"
                  >
                    Cerrar otros dispositivos
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'app' && (
            <div key="tab-app" className="space-y-3 text-xs animate-tab-next">
              {/* Selector de 5 temas (2 base + 3 tendencias no genericas) */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2.5">
                <div>
                  <p className="font-bold text-white">Apariencia y paleta</p>
                  <p className="text-[11px] text-slate-400">Probá los 2 temas base o las 3 paletas de tendencia para elegir estilo.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {UI_THEMES.map((t) => {
                    const active = theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={(e) => handleThemeSelect(t.id, e)}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-lime-400 bg-lime-400/15 shadow-sm'
                            : 'border-slate-800 bg-slate-900/90 hover:border-slate-600'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-white truncate">{t.name}</span>
                            <span className="rounded px-1.5 py-0.5 text-[9px] font-bold bg-slate-800 text-slate-300 shrink-0">
                              {t.category}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 truncate mt-0.5">{t.tagline}</p>
                        </div>
                        <div className="flex items-center -space-x-1 shrink-0">
                          {t.swatches.map((hex, i) => (
                            <span
                              key={i}
                              className="h-4 w-4 rounded-full border border-white/25"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recordatorios Push */}
              {isPushSupported() && (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {pushStatus.subscribedCount > 0 ? (
                      <Bell className="h-4 w-4 text-lime-400" />
                    ) : (
                      <BellOff className="h-4 w-4 text-slate-400" />
                    )}
                    <div>
                      <p className="font-bold text-white">Recordatorios</p>
                      <p className="text-[11px] text-slate-400">
                        {pushStatus.subscribedCount > 0
                          ? 'Activos en este dispositivo.'
                          : 'Avisos suaves en tu horario elegido.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={handleTogglePush}
                    className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 font-bold text-slate-100 hover:border-lime-400"
                  >
                    {pushBusy ? '...' : pushStatus.subscribedCount > 0 ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              )}

              {/* Instalar PWA */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Download className="h-4 w-4 text-cyan-400" />
                    <div>
                      <p className="font-bold text-white">Usar como app en el teléfono</p>
                      <p className="text-[11px] text-slate-400">
                        {pwaInstall.isInstalled
                          ? 'Ya está instalada en tu pantalla.'
                          : pwaInstall.canPrompt
                            ? 'Acceso directo rápido sin ocupar espacio.'
                            : pwaInstall.isIos
                              ? 'En Safari: tocá Compartir ↑ y "Agregar a inicio".'
                              : 'Abrí el menú del navegador y tocá "Instalar app".'}
                      </p>
                    </div>
                  </div>
                  {pwaInstall.canPrompt && !pwaInstall.isInstalled && (
                    <button
                      type="button"
                      onClick={pwaInstall.promptInstall}
                      className="shrink-0 rounded-xl bg-cyan-500 px-3 py-2 font-extrabold text-slate-950 hover:bg-cyan-400"
                    >
                      Instalar
                    </button>
                  )}
                </div>
              </div>

              {/* Version y actualizaciones */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-white">Versión {appVersion || '2.5.0'}</p>
                  <p className="text-[11px] text-slate-400">{updateMsg || 'Actualizaciones automáticas activas.'}</p>
                </div>
                <button
                  type="button"
                  onClick={handleManualUpdateCheck}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 font-bold text-slate-200 hover:border-lime-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Revisar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
