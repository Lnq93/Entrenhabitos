import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  X,
  ShieldCheck,
  FileText,
  HelpCircle,
  Scale,
  RotateCcw,
  Download,
  Edit3,
  Trash2,
  BellOff,
  ChevronDown,
  ChevronUp,
  Search,
  Send,
  AlertTriangle,
  CheckCircle2,
  Building2,
  User
} from 'lucide-react';
import {
  deleteMyAccount,
  exportMyData,
  getLegalDocuments,
  getMyPrivacy,
  rectifyMyProfile,
  submitArrepentimiento,
  updatePrivacyPreferences
} from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAnimatedOpen } from '../hooks/useAnimatedOpen.js';

const TABS = [
  { id: 'privacidad', label: 'Privacidad', icon: ShieldCheck },
  { id: 'terminos', label: 'Términos', icon: FileText },
  { id: 'faq', label: 'Preguntas (FAQ)', icon: HelpCircle },
  { id: 'arco', label: 'Derechos ARCO', icon: Scale },
  { id: 'arrepentimiento', label: 'Arrepentimiento', icon: RotateCcw }
];

function triggerJsonDownload(payload, filename) {
  if (typeof window === 'undefined' || typeof Blob === 'undefined') return;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

function formatUtcDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('es-AR', {
      dateStyle: 'short',
      timeStyle: 'short'
    });
  } catch {
    return String(iso);
  }
}

export function TrustCenterModal({ open, activeTab = 'privacidad', onSelectTab, onClose }) {
  const { user, refreshUser, logout } = useAuth();
  const [legalPayload, setLegalPayload] = useState(null);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState('');

  // Privacidad B2C vs B2B
  const [privacyMode, setPrivacyMode] = useState('b2c');

  // FAQ + Consulta Legal
  const [faqSearch, setFaqSearch] = useState('');
  const [openFaqId, setOpenFaqId] = useState('faq-arco');
  const [consultForm, setConsultForm] = useState({ nombre: '', email: '', motivo: '' });
  const [consultStatus, setConsultStatus] = useState({ busy: false, error: '', receipt: null });

  // Derechos ARCO
  const [myPrivacy, setMyPrivacy] = useState(null);
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const [arcoFeedback, setArcoFeedback] = useState({ type: '', message: '' });
  const [rectifyForm, setRectifyForm] = useState({ nombre: '', edad: '', profesion: '' });
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deletePending, setDeletePending] = useState(false);

  // Boton de Arrepentimiento
  const [arrepForm, setArrepForm] = useState({ nombre: '', email: '', motivo: '' });
  const [arrepStatus, setArrepStatus] = useState({ busy: false, error: '', receipt: null });

  useEffect(() => {
    if (!open || legalPayload) return;
    let mounted = true;
    setDocsLoading(true);
    setDocsError('');
    getLegalDocuments()
      .then((res) => {
        if (mounted) setLegalPayload(res);
      })
      .catch((err) => {
        if (mounted) setDocsError(err.message || 'No se pudieron cargar los documentos legales');
      })
      .finally(() => {
        if (mounted) setDocsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [open, legalPayload]);

  const loadMyPrivacy = useCallback(async () => {
    if (!user?.id) {
      setMyPrivacy(null);
      return;
    }
    setPrivacyBusy(true);
    try {
      const res = await getMyPrivacy();
      setMyPrivacy(res);
      setRectifyForm({
        nombre: res.user?.nombre || '',
        edad: res.user?.edad !== null && res.user?.edad !== undefined ? String(res.user.edad) : '',
        profesion: res.user?.profesion || ''
      });
    } catch (err) {
      setArcoFeedback({ type: 'error', message: err.message || 'No se pudo cargar tu historial ARCO' });
    } finally {
      setPrivacyBusy(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (open && user?.id && activeTab === 'arco') {
      loadMyPrivacy();
    }
  }, [open, user?.id, activeTab, loadMyPrivacy]);

  useEffect(() => {
    if (open && user) {
      setConsultForm((prev) => ({
        ...prev,
        nombre: prev.nombre || user.nombre || '',
        email: prev.email || user.email || ''
      }));
      setArrepForm((prev) => ({
        ...prev,
        nombre: prev.nombre || user.nombre || '',
        email: prev.email || user.email || ''
      }));
    }
  }, [open, user]);

  const docs = legalPayload?.documents || null;
  const { rendered, backdropClass, sheetClass } = useAnimatedOpen(open, 200);
  const filteredFaqs = useMemo(() => {
    const list = docs?.faqs || [];
    const term = faqSearch.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (f) =>
        f.pregunta.toLowerCase().includes(term) ||
        f.respuesta.toLowerCase().includes(term) ||
        f.categoria.toLowerCase().includes(term)
    );
  }, [docs?.faqs, faqSearch]);

  if (!rendered) return null;

  const handleConsultSubmit = async (e) => {
    e.preventDefault();
    setConsultStatus({ busy: true, error: '', receipt: null });
    try {
      const res = await submitArrepentimiento({
        ...consultForm,
        tipo: 'CONSULTA_LEGAL'
      });
      setConsultStatus({ busy: false, error: '', receipt: res });
      setConsultForm((prev) => ({ ...prev, motivo: '' }));
    } catch (err) {
      setConsultStatus({ busy: false, error: err.message || 'No se pudo enviar tu consulta', receipt: null });
    }
  };

  const handleArrepSubmit = async (e) => {
    e.preventDefault();
    setArrepStatus({ busy: true, error: '', receipt: null });
    try {
      const res = await submitArrepentimiento({
        ...arrepForm,
        tipo: 'ARREPENTIMIENTO'
      });
      setArrepStatus({ busy: false, error: '', receipt: res });
      setArrepForm((prev) => ({ ...prev, motivo: '' }));
    } catch (err) {
      setArrepStatus({ busy: false, error: err.message || 'No se pudo registrar la solicitud', receipt: null });
    }
  };

  const handleExportData = async () => {
    setPrivacyBusy(true);
    setArcoFeedback({ type: '', message: '' });
    try {
      const res = await exportMyData();
      triggerJsonDownload(res, `entrenhabitos-mis-datos-${res.codigoTramite}.json`);
      setArcoFeedback({
        type: 'ok',
        message: `Descarga lista (${res.codigoTramite}). Se registró tu ejercicio del derecho de Acceso (Art. 14 Ley 25.326).`
      });
      await loadMyPrivacy();
    } catch (err) {
      setArcoFeedback({ type: 'error', message: err.message || 'No se pudieron exportar tus datos' });
    } finally {
      setPrivacyBusy(false);
    }
  };

  const handleRectifySubmit = async (e) => {
    e.preventDefault();
    setPrivacyBusy(true);
    setArcoFeedback({ type: '', message: '' });
    try {
      const res = await rectifyMyProfile({
        nombre: rectifyForm.nombre,
        edad: rectifyForm.edad ? Number(rectifyForm.edad) : null,
        profesion: rectifyForm.profesion || null
      });
      await refreshUser();
      await loadMyPrivacy();
      setArcoFeedback({
        type: 'ok',
        message: `Perfil rectificado correctamente (${res.codigoTramite}).`
      });
    } catch (err) {
      setArcoFeedback({ type: 'error', message: err.message || 'No se pudo rectificar el perfil' });
    } finally {
      setPrivacyBusy(false);
    }
  };

  const handleToggleComms = async () => {
    if (!myPrivacy) return;
    setPrivacyBusy(true);
    setArcoFeedback({ type: '', message: '' });
    try {
      const nextVal = !myPrivacy.aceptoComunicaciones;
      const res = await updatePrivacyPreferences({
        aceptoComunicaciones: nextVal,
        renovarConsentimiento: nextVal
      });
      await loadMyPrivacy();
      setArcoFeedback({
        type: 'ok',
        message: nextVal
          ? 'Recordatorios opcionales reactivados y consentimiento registrado.'
          : `Derecho de Oposición aplicado (${res.codigoTramite}): no recibirás comunicaciones no esenciales.`
      });
    } catch (err) {
      setArcoFeedback({ type: 'error', message: err.message || 'Error al actualizar preferencias' });
    } finally {
      setPrivacyBusy(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeletePending(true);
    setArcoFeedback({ type: '', message: '' });
    try {
      const res = await deleteMyAccount(deleteConfirm);
      setDeleteConfirm('');
      setArcoFeedback({
        type: 'ok',
        message: `Cuenta eliminada definitivamente en cascada (${res.codigoTramite}). Cerrando sesión...`
      });
      setTimeout(() => {
        logout();
        onClose();
      }, 1400);
    } catch (err) {
      setArcoFeedback({ type: 'error', message: err.message || 'No se pudo eliminar la cuenta' });
    } finally {
      setDeletePending(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-2 sm:p-4 ${backdropClass}`}
      onClick={onClose}
    >
      <div
        className={`w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden ${sheetClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-4 sm:px-6 py-4 bg-slate-950/70">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                Centro de Confianza Legal y Derechos ARCO
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Ley N° 25.326 · Res. AAIP 47/2018 · Ley 24.240 — Versión {legalPayload?.versions?.privacidad || '1.0.0-AR'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar Centro de Confianza"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-800 bg-slate-950/40 px-4 sm:px-6 py-2.5 shrink-0">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTab(t.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-lime-400 text-slate-950'
                    : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 pb-16 sm:p-6 space-y-5 text-sm text-slate-200">
          {docsLoading ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-6 text-center text-slate-400">
              Cargando documentación legal vigente...
            </div>
          ) : docsError ? (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
              {docsError}
            </div>
          ) : docs ? (
            <>
              {/* TAB 1: PRIVACIDAD B2C / B2B */}
              {activeTab === 'privacidad' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-4 text-xs leading-relaxed text-cyan-100">
                    {docs.resumenEjecutivo}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPrivacyMode('b2c')}
                      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        privacyMode === 'b2c'
                          ? 'bg-cyan-400 text-slate-950'
                          : 'border border-slate-700 bg-slate-800 text-slate-300'
                      }`}
                    >
                      <User className="h-3.5 w-3.5" /> Usuarios Finales (B2C)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrivacyMode('b2b')}
                      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        privacyMode === 'b2b'
                          ? 'bg-cyan-400 text-slate-950'
                          : 'border border-slate-700 bg-slate-800 text-slate-300'
                      }`}
                    >
                      <Building2 className="h-3.5 w-3.5" /> Gimnasios y Empresas (B2B)
                    </button>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-base font-extrabold text-white">
                      {privacyMode === 'b2c' ? docs.privacidadB2C.titulo : docs.privacidadB2B.titulo}
                    </h3>
                    {(privacyMode === 'b2c' ? docs.privacidadB2C.secciones : docs.privacidadB2B.secciones).map(
                      (sec) => (
                        <div key={sec.titulo} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                          <h4 className="text-xs font-bold uppercase tracking-wide text-lime-300 mb-1.5">
                            {sec.titulo}
                          </h4>
                          <p className="text-xs leading-relaxed text-slate-300">{sec.contenido}</p>
                        </div>
                      )
                    )}
                  </div>

                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                      Leyenda Obligatoria — Órgano de Control AAIP (Ley N° 25.326)
                    </p>
                    <p className="text-xs leading-relaxed text-amber-100/90 italic">{docs.leyendaAaip}</p>
                  </div>
                </div>
              )}

              {/* TAB 2: TERMINOS Y DESLINDE MEDICO */}
              {activeTab === 'terminos' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-100 space-y-1">
                      <p className="font-bold">Aviso Importante sobre Salud y Aptitud Física</p>
                      <p>
                        Entrenhábitos es un sistema conductual de adherencia al hábito. No reemplaza evaluación médica,
                        certificado de aptitud física vigente ni atención psicoterapéutica presencial.
                      </p>
                    </div>
                  </div>

                  <h3 className="text-base font-extrabold text-white">{docs.terminos.titulo}</h3>
                  <div className="space-y-3">
                    {docs.terminos.secciones.map((sec) => (
                      <div key={sec.titulo} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                        <h4 className="text-xs font-bold uppercase tracking-wide text-cyan-300 mb-1.5">
                          {sec.titulo}
                        </h4>
                        <p className="text-xs leading-relaxed text-slate-300">{sec.contenido}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: FAQ + CONSULTA */}
              {activeTab === 'faq' && (
                <div className="space-y-5">
                  <div className="relative">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={faqSearch}
                      onChange={(e) => setFaqSearch(e.target.value)}
                      placeholder="Buscá por palabra clave (ej. ARCO, Brasil, médico, borrar, demo)..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    {filteredFaqs.map((faq) => {
                      const isOpen = openFaqId === faq.id;
                      return (
                        <div key={faq.id} className="rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                            className="w-full flex items-center justify-between gap-3 p-3.5 text-left hover:bg-slate-800/40 transition"
                          >
                            <div className="min-w-0">
                              <span className="inline-block rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-lime-300 mb-1">
                                {faq.categoria}
                              </span>
                              <p className="text-xs sm:text-sm font-bold text-slate-100">{faq.pregunta}</p>
                            </div>
                            {isOpen ? (
                              <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                            )}
                          </button>
                          {isOpen && (
                            <div className="px-3.5 pb-3.5 pt-1 text-xs leading-relaxed text-slate-300 border-t border-slate-800/80">
                              {faq.respuesta}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {filteredFaqs.length === 0 && (
                      <p className="text-xs text-slate-400 text-center py-4">
                        No encontramos preguntas frecuentes con ese término. Podés enviarnos tu duda abajo.
                      </p>
                    )}
                  </div>

                  {/* Formulario de consulta legal */}
                  <form
                    onSubmit={handleConsultSubmit}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3"
                  >
                    <h4 className="text-xs font-extrabold uppercase tracking-wide text-cyan-300">
                      ¿Tenés otra duda legal o de privacidad? Escribinos directo
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={consultForm.nombre}
                        onChange={(e) => setConsultForm((p) => ({ ...p, nombre: e.target.value }))}
                        placeholder="Tu nombre"
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                      />
                      <input
                        type="email"
                        required
                        value={consultForm.email}
                        onChange={(e) => setConsultForm((p) => ({ ...p, email: e.target.value }))}
                        placeholder="tu@correo.com"
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <textarea
                      required
                      minLength={5}
                      rows={2}
                      value={consultForm.motivo}
                      onChange={(e) => setConsultForm((p) => ({ ...p, motivo: e.target.value }))}
                      placeholder="Escribí tu consulta sobre privacidad, datos personales o términos..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                    />
                    {consultStatus.error && (
                      <p className="text-xs text-red-300">{consultStatus.error}</p>
                    )}
                    {consultStatus.receipt && (
                      <div className="rounded-lg border border-lime-500/40 bg-lime-500/10 p-2.5 text-xs text-lime-200">
                        Consulta registrada con código <strong>{consultStatus.receipt.codigoTramite}</strong>.
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={consultStatus.busy}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300 disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {consultStatus.busy ? 'Enviando...' : 'Enviar Consulta Legal'}
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 4: DERECHOS ARCO AUTOGESTIONADOS */}
              {activeTab === 'arco' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {docs.derechosArco.map((item) => (
                      <div key={item.letra} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-lime-400 text-xs font-black text-slate-950">
                            {item.letra}
                          </span>
                          <span className="text-xs font-extrabold text-white">{item.nombre}</span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-slate-300">{item.descripcion}</p>
                      </div>
                    ))}
                  </div>

                  {arcoFeedback.message && (
                    <div
                      className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 ${
                        arcoFeedback.type === 'error'
                          ? 'border-red-500/40 bg-red-500/10 text-red-200'
                          : 'border-lime-500/40 bg-lime-500/10 text-lime-200'
                      }`}
                    >
                      {arcoFeedback.type === 'error' ? (
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      )}
                      <span>{arcoFeedback.message}</span>
                    </div>
                  )}

                  {!user ? (
                    <div className="rounded-xl border border-slate-700 bg-slate-950/70 p-4 text-xs text-slate-300">
                      Iniciá sesión (o creá una cuenta desde «Nuevo Alumno») para descargar tu expediente en JSON,
                      rectificar tus datos, gestionar oposiciones o eliminar tu cuenta en vivo.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {myPrivacy?.user?.esDemo && (
                        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-100">
                          Estás usando una <strong>cuenta demo compartida</strong>. Podés probar{' '}
                          <strong>Acceso (exportar JSON)</strong> y <strong>Oposición</strong>. Para probar{' '}
                          <strong>Rectificación</strong> o <strong>Supresión definitiva</strong>, registrá tu propia
                          cuenta en «Nuevo Alumno».
                        </div>
                      )}

                      {/* Acceso + Oposición */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5">
                          <h4 className="text-xs font-extrabold text-lime-300 uppercase">
                            A — Acceso y Portabilidad
                          </h4>
                          <p className="text-xs text-slate-300">
                            Descargá tu perfil, planes, check-ins, entrevistas y consentimientos en formato JSON (sin
                            contraseña).
                          </p>
                          <button
                            type="button"
                            disabled={privacyBusy}
                            onClick={handleExportData}
                            className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-lime-300 disabled:opacity-60"
                          >
                            <Download className="h-3.5 w-3.5" /> Exportar mis datos (JSON)
                          </button>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5">
                          <h4 className="text-xs font-extrabold text-cyan-300 uppercase">
                            O — Oposición a Comunicaciones
                          </h4>
                          <p className="text-xs text-slate-300">
                            Estado actual:{' '}
                            <strong className={myPrivacy?.aceptoComunicaciones ? 'text-lime-300' : 'text-amber-300'}>
                              {myPrivacy?.aceptoComunicaciones ? 'Comunicaciones habilitadas' : 'Oposición activa'}
                            </strong>
                          </p>
                          <button
                            type="button"
                            disabled={privacyBusy || !myPrivacy}
                            onClick={handleToggleComms}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-100 hover:border-cyan-400 disabled:opacity-60"
                          >
                            <BellOff className="h-3.5 w-3.5" />
                            {myPrivacy?.aceptoComunicaciones
                              ? 'Oponerme a comunicaciones'
                              : 'Volver a autorizar recordatorios'}
                          </button>
                        </div>
                      </div>

                      {/* Rectificación */}
                      <form
                        onSubmit={handleRectifySubmit}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3"
                      >
                        <div className="flex items-center gap-2">
                          <Edit3 className="h-4 w-4 text-cyan-300" />
                          <h4 className="text-xs font-extrabold uppercase text-white">
                            R — Rectificar mis datos de perfil
                          </h4>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <input
                            type="text"
                            required
                            minLength={2}
                            disabled={myPrivacy?.user?.esDemo}
                            value={rectifyForm.nombre}
                            onChange={(e) => setRectifyForm((p) => ({ ...p, nombre: e.target.value }))}
                            placeholder="Nombre completo"
                            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 disabled:opacity-50"
                          />
                          <input
                            type="number"
                            min={14}
                            max={110}
                            disabled={myPrivacy?.user?.esDemo}
                            value={rectifyForm.edad}
                            onChange={(e) => setRectifyForm((p) => ({ ...p, edad: e.target.value }))}
                            placeholder="Edad"
                            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 disabled:opacity-50"
                          />
                          <input
                            type="text"
                            disabled={myPrivacy?.user?.esDemo}
                            value={rectifyForm.profesion}
                            onChange={(e) => setRectifyForm((p) => ({ ...p, profesion: e.target.value }))}
                            placeholder="Profesión"
                            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 disabled:opacity-50"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={privacyBusy || myPrivacy?.user?.esDemo}
                          className="rounded-xl bg-slate-800 border border-slate-600 px-3.5 py-2 text-xs font-bold text-slate-100 hover:border-lime-400 disabled:opacity-50"
                        >
                          Guardar Rectificación
                        </button>
                      </form>

                      {/* Historial Consentimientos y Trámites */}
                      {myPrivacy && (
                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5">
                          <h4 className="text-xs font-extrabold uppercase text-slate-300">
                            Trazabilidad Legal ({myPrivacy.consentimientos?.length || 0} consentimientos ·{' '}
                            {myPrivacy.solicitudes?.length || 0} trámites ARCO)
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                            <div className="space-y-1.5 max-h-36 overflow-y-auto">
                              {(myPrivacy.consentimientos || []).map((c) => (
                                <div key={c.id} className="rounded-lg border border-slate-800 bg-slate-900/90 p-2">
                                  <div className="font-bold text-lime-300">
                                    Versión {c.version_terminos} · {formatUtcDate(c.aceptado_en)}
                                  </div>
                                  <div className="text-slate-400">
                                    Sensibles: {c.acepto_datos_sensibles ? 'Sí' : 'No'} · Comms:{' '}
                                    {c.acepto_comunicaciones ? 'Sí' : 'No'}
                                  </div>
                                </div>
                              ))}
                              {myPrivacy.consentimientos?.length === 0 && (
                                <p className="text-slate-500">Sin consentimientos registrados aún en esta cuenta demo.</p>
                              )}
                            </div>
                            <div className="space-y-1.5 max-h-36 overflow-y-auto">
                              {(myPrivacy.solicitudes || []).map((s) => (
                                <div key={s.id} className="rounded-lg border border-slate-800 bg-slate-900/90 p-2">
                                  <div className="font-bold text-cyan-300">
                                    {s.codigo_tramite} ({s.tipo})
                                  </div>
                                  <div className="text-slate-400">
                                    {s.estado} · {formatUtcDate(s.creado_en)}
                                  </div>
                                </div>
                              ))}
                              {myPrivacy.solicitudes?.length === 0 && (
                                <p className="text-slate-500">Todavía no ejecutaste trámites ARCO en esta sesión.</p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Cancelación / Supresión definitiva */}
                      <form
                        onSubmit={handleDeleteAccount}
                        className="rounded-xl border border-red-500/40 bg-red-950/20 p-4 space-y-2.5"
                      >
                        <div className="flex items-center gap-2 text-red-300">
                          <Trash2 className="h-4 w-4" />
                          <h4 className="text-xs font-extrabold uppercase">
                            C — Cancelación y Supresión Irreversible (Zona Peligrosa)
                          </h4>
                        </div>
                        <p className="text-xs text-red-200/80">
                          Elimina físicamente tu usuario, check-ins, planes y notas en PostgreSQL (Res. AAIP 47/2018).
                          Para confirmar escribí exactamente <code>ELIMINAR MI CUENTA</code>:
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            disabled={myPrivacy?.user?.esDemo}
                            value={deleteConfirm}
                            onChange={(e) => setDeleteConfirm(e.target.value)}
                            placeholder="ELIMINAR MI CUENTA"
                            className="flex-1 rounded-xl border border-red-500/40 bg-slate-950 px-3 py-2 text-xs text-red-100 placeholder-red-400/50 disabled:opacity-50"
                          />
                          <button
                            type="submit"
                            disabled={
                              deletePending || myPrivacy?.user?.esDemo || deleteConfirm.trim() !== 'ELIMINAR MI CUENTA'
                            }
                            className="rounded-xl bg-red-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-red-500 disabled:opacity-40"
                          >
                            {deletePending ? 'Eliminando...' : 'Eliminar Cuenta Definitivamente'}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: BOTON DE ARREPENTIMIENTO SIN LOGIN */}
              {activeTab === 'arrepentimiento' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-4 text-xs leading-relaxed text-cyan-100 space-y-1">
                    <p className="font-bold">Botón de Arrepentimiento — Ley N° 24.240 / Art. 1110 CCyCN / Res. 424/2020</p>
                    <p>
                      Podés solicitar la revocación de cualquier suscripción o contratación digital dentro de los{' '}
                      <strong>10 días corridos</strong> sin costo ni penalidad y sin necesidad de iniciar sesión. Te
                      entregamos tu código de trámite al instante.
                    </p>
                  </div>

                  <form
                    onSubmit={handleArrepSubmit}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre completo</label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={arrepForm.nombre}
                          onChange={(e) => setArrepForm((p) => ({ ...p, nombre: e.target.value }))}
                          placeholder="Tu nombre y apellido"
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-lime-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">Correo electrónico</label>
                        <input
                          type="email"
                          required
                          value={arrepForm.email}
                          onChange={(e) => setArrepForm((p) => ({ ...p, email: e.target.value }))}
                          placeholder="tu@correo.com"
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-lime-400 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Detalle de la baja o arrepentimiento
                      </label>
                      <textarea
                        required
                        minLength={5}
                        rows={3}
                        value={arrepForm.motivo}
                        onChange={(e) => setArrepForm((p) => ({ ...p, motivo: e.target.value }))}
                        placeholder="Ej. Solicito revocar mi suscripción realizada el día..."
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-lime-400 focus:outline-none"
                      />
                    </div>
                    {arrepStatus.error && <p className="text-xs text-red-300">{arrepStatus.error}</p>}
                    {arrepStatus.receipt && (
                      <div className="rounded-xl border border-lime-500/40 bg-lime-500/10 p-3 text-xs text-lime-200 space-y-1">
                        <p className="font-bold">
                          Solicitud registrada — Código de trámite: {arrepStatus.receipt.codigoTramite}
                        </p>
                        <p>{arrepStatus.receipt.mensaje}</p>
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={arrepStatus.busy}
                      className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-lime-300 disabled:opacity-60"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {arrepStatus.busy ? 'Registrando trámite...' : 'Confirmar Solicitud de Arrepentimiento'}
                    </button>
                  </form>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
