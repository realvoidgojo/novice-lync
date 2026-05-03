import { get, set } from 'idb-keyval';

const IDENTITY_KEY_NAME = 'e2e-identity-key';

/**
 * Standardised Professional E2E Implementation
 * Uses ECDH (P-256) for Key Agreement and AES-256-GCM for Message Encryption.
 */

export async function getOrGenerateIdentityKey(): Promise<string> {
  let existing = await get(IDENTITY_KEY_NAME);
  
  // If the key exists but is not for ECDH or missing deriveBits usage, clear it
  if (existing && (
    existing.publicKey.algorithm.name !== 'ECDH' || 
    existing.publicKey.algorithm.namedCurve !== 'P-256' ||
    !existing.privateKey.usages.includes('deriveBits')
  )) {
    console.warn('Detected legacy or incompatible identity key (missing usages). Regenerating...');
    existing = null;
  }

  if (existing) {
    const publicKeyBuffer = await window.crypto.subtle.exportKey('spki', existing.publicKey);
    return btoa(String.fromCharCode(...new Uint8Array(publicKeyBuffer)));
  }

  const keyPair = await window.crypto.subtle.generateKey(
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    true,
    ['deriveKey', 'deriveBits']
  );

  await set(IDENTITY_KEY_NAME, keyPair);
  
  const publicKeyBuffer = await window.crypto.subtle.exportKey('spki', keyPair.publicKey);
  return btoa(String.fromCharCode(...new Uint8Array(publicKeyBuffer)));
}

export async function getIdentityPrivateKey(): Promise<CryptoKey | null> {
  const keyPair = await get(IDENTITY_KEY_NAME);
  if (!keyPair) return null;
  // Ensure it's the correct type
  if (keyPair.publicKey.algorithm.name !== 'ECDH') return null;
  return keyPair.privateKey;
}

export function isLikelyRSAKey(base64Key: string): boolean {
  // P-256 SPKI is ~91 bytes raw, base64 length ~124.
  // RSA-2048 SPKI is ~294 bytes raw, base64 length ~392.
  return base64Key.length > 200;
}

export async function importExternalPublicKey(base64Key: string): Promise<CryptoKey> {
  try {
    if (isLikelyRSAKey(base64Key)) {
      throw new Error('Detected legacy RSA key. Peer needs to refresh their session.');
    }

    const binaryString = atob(base64Key);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    return await window.crypto.subtle.importKey(
      'spki',
      bytes.buffer,
      {
        name: 'ECDH',
        namedCurve: 'P-256',
      },
      true,
      []
    );
  } catch (err: any) {
    console.error('Failed to import public key:', err);
    throw new Error(err.message || 'Incompatible public key format');
  }
}

export async function deriveAESKey(privateKey: CryptoKey, publicKey: CryptoKey): Promise<CryptoKey> {
  const sharedSecret = await window.crypto.subtle.deriveBits(
    {
      name: 'ECDH',
      public: publicKey,
    },
    privateKey,
    256
  );

  // Use HKDF to derive the final AES key from the shared secret
  // This is a professional standard (Signal/WhatsApp/Telegram-like)
  const salt = new TextEncoder().encode('novicelync-e2e-v1');
  const info = new TextEncoder().encode('message-encryption');

  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    sharedSecret,
    'HKDF',
    false,
    ['deriveKey']
  );

  return await window.crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      salt,
      info,
      hash: 'SHA-256',
    },
    baseKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptE2E(text: string, aesKey: CryptoKey): Promise<string> {
  const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 12 bytes for GCM
  const encoder = new TextEncoder();
  const encoded = encoder.encode(text);

  const encrypted = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    aesKey,
    encoded
  );

  // Combine IV and Ciphertext for transport
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(encrypted), iv.length);

  return btoa(String.fromCharCode(...combined));
}

export async function decryptE2E(combinedBase64: string, aesKey: CryptoKey): Promise<string> {
  const combined = new Uint8Array(
    atob(combinedBase64)
      .split('')
      .map((c) => c.charCodeAt(0))
  );

  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12);

  const decrypted = await window.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    aesKey,
    ciphertext
  );

  return new TextDecoder().decode(decrypted);
}
