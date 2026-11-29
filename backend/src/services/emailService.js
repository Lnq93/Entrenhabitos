import { getConfig } from '../config/env.js';

/**
 * Devuelve el estado del transporte transaccional de correo sin exponer secretos.
 */
export function getEmailTransportStatus() {
  const config = getConfig();
  const hasResend = config.emailProvider !== 'disabled' && Boolean(config.resendApiKey);
  return {
    enabled: hasResend,
    provider: hasResend ? (config.emailProvider === 'disabled' ? 'resend' : config.emailProvider) : 'disabled'
  };
}

/**
 * Envia correo transaccional via Resend API cuando esta configurado.
 * Si no hay proveedor configurado, retorna modo diferido sin lanzar error.
 */
export async function sendTransactionalEmail({ to, subject, text, html }) {
  const config = getConfig();
  const status = getEmailTransportStatus();
  if (!status.enabled || !to) {
    return {
      delivered: false,
      mode: 'deferred_no_provider',
      provider: status.provider
    };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: config.emailFrom,
        to: Array.isArray(to) ? to : [to],
        subject,
        text,
        html
      })
    });

    if (!response.ok) {
      return {
        delivered: false,
        mode: 'provider_error',
        provider: status.provider,
        status: response.status
      };
    }

    const body = await response.json().catch(() => ({}));
    return {
      delivered: true,
      mode: 'sent',
      provider: status.provider,
      id: body?.id || null
    };
  } catch {
    return {
      delivered: false,
      mode: 'network_error',
      provider: status.provider
    };
  }
}
