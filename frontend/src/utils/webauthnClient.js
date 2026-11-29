function b64urlToUint8Array(b64url = '') {
  const pad = '='.repeat((4 - (b64url.length % 4)) % 4);
  const b64 = (b64url + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(b64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    arr[i] = raw.charCodeAt(i);
  }
  return arr;
}

function bufferToB64url(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let str = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    str += String.fromCharCode(bytes[i]);
  }
  return window.btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function isWebAuthnSupported() {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    Boolean(navigator?.credentials?.create && navigator?.credentials?.get)
  );
}

export async function startPasskeyRegistration(options) {
  const publicKey = {
    ...options,
    challenge: b64urlToUint8Array(options.challenge),
    user: {
      ...options.user,
      id: b64urlToUint8Array(options.user.id)
    },
    excludeCredentials: (options.excludeCredentials || []).map((c) => ({
      ...c,
      id: b64urlToUint8Array(c.id)
    }))
  };

  const credential = await navigator.credentials.create({ publicKey });
  if (!credential) {
    throw new Error('No se completó el registro biométrico.');
  }

  return {
    id: credential.id,
    rawId: bufferToB64url(credential.rawId),
    type: credential.type,
    authenticatorAttachment: credential.authenticatorAttachment || undefined,
    clientExtensionResults: credential.getClientExtensionResults?.() || {},
    response: {
      attestationObject: bufferToB64url(credential.response.attestationObject),
      clientDataJSON: bufferToB64url(credential.response.clientDataJSON),
      transports: credential.response.getTransports?.() || []
    }
  };
}

export async function startPasskeyAuthentication(options) {
  const publicKey = {
    ...options,
    challenge: b64urlToUint8Array(options.challenge),
    allowCredentials: (options.allowCredentials || []).map((c) => ({
      ...c,
      id: b64urlToUint8Array(c.id)
    }))
  };

  const assertion = await navigator.credentials.get({ publicKey });
  if (!assertion) {
    throw new Error('No se completó la verificación biométrica.');
  }

  return {
    id: assertion.id,
    rawId: bufferToB64url(assertion.rawId),
    type: assertion.type,
    authenticatorAttachment: assertion.authenticatorAttachment || undefined,
    clientExtensionResults: assertion.getClientExtensionResults?.() || {},
    response: {
      authenticatorData: bufferToB64url(assertion.response.authenticatorData),
      clientDataJSON: bufferToB64url(assertion.response.clientDataJSON),
      signature: bufferToB64url(assertion.response.signature),
      userHandle: assertion.response.userHandle
        ? bufferToB64url(assertion.response.userHandle)
        : undefined
    }
  };
}
