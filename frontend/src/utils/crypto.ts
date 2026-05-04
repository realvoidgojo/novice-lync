import { get, set, del } from 'idb-keyval';

const getIdentityKeyName = (userId: string) => `e2e-identity-key-${userId}`;
const DEVICE_ID_KEY = 'e2e-device-id';

export function getDeviceId(): string {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY);
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  }
  return deviceId;
}

/**
 * Standardised Professional E2E Implementation
 * Uses ECDH (P-256) for Key Agreement and AES-256-GCM for Message Encryption.
 */

export async function getOrGenerateIdentityKey(userId: string): Promise<string> {
  const keyName = getIdentityKeyName(userId);
  let existing = await get(keyName);
  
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

  await set(keyName, keyPair);
  
  const publicKeyBuffer = await window.crypto.subtle.exportKey('spki', keyPair.publicKey);
  return btoa(String.fromCharCode(...new Uint8Array(publicKeyBuffer)));
}

export async function getIdentityPrivateKey(userId: string): Promise<CryptoKey | null> {
  const keyPair = await get(getIdentityKeyName(userId));
  if (!keyPair) return null;
  // Ensure it's the correct type
  if (keyPair.publicKey.algorithm.name !== 'ECDH') return null;
  return keyPair.privateKey;
}

export async function exportPrivateKey(key: CryptoKey): Promise<string> {
  const exported = await window.crypto.subtle.exportKey('pkcs8', key);
  return btoa(String.fromCharCode(...new Uint8Array(exported)));
}

export async function importPrivateKey(pkcs8Base64: string): Promise<CryptoKey> {
  const binaryString = atob(pkcs8Base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  return await window.crypto.subtle.importKey(
    'pkcs8',
    bytes.buffer,
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    true,
    ['deriveKey', 'deriveBits']
  );
}

export async function storeKeyPair(userId: string, publicKey: CryptoKey, privateKey: CryptoKey) {
  await set(getIdentityKeyName(userId), { publicKey, privateKey });
}

export async function deriveKeyFromPassphrase(passphrase: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const passphraseBytes = encoder.encode(passphrase);
  
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    passphraseBytes,
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as any,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptBackup(pkcs8: string, passphrase: string): Promise<{ ciphertext: string, salt: string, iv: string, iterations: number }> {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const iterations = 250000;
  
  const key = await deriveKeyFromPassphrase(passphrase, salt, iterations);
  const encodedData = new TextEncoder().encode(pkcs8);
  
  const encrypted = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encodedData
  );

  return {
    ciphertext: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
    salt: btoa(String.fromCharCode(...salt)),
    iv: btoa(String.fromCharCode(...iv)),
    iterations
  };
}

export async function decryptBackup(backup: { ciphertext: string, salt: string, iv: string, iterations: number }, passphrase: string): Promise<string> {
  const salt = new Uint8Array(atob(backup.salt).split('').map(c => c.charCodeAt(0)));
  const iv = new Uint8Array(atob(backup.iv).split('').map(c => c.charCodeAt(0)));
  const ciphertext = new Uint8Array(atob(backup.ciphertext).split('').map(c => c.charCodeAt(0)));
  
  const key = await deriveKeyFromPassphrase(passphrase, salt, backup.iterations);
  
  const decrypted = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );

  return new TextDecoder().decode(decrypted);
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
      salt: salt as any,
      info: info as any,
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
