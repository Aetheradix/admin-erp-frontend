const ENCRYPTED_CHAT_PREFIX = 'E2EE:v1:';
const PASSPHRASE_STORAGE_KEY = 'aether_chat_e2ee_passphrases_v1';
const PBKDF2_ITERATIONS = 100_000;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

const derivedKeyCache = new Map<string, Promise<CryptoKey>>();
const decryptedTextCache = new Map<string, string>();
let keyRevision = 0;

export interface DecryptedChatPayload {
  text: string;
  isEncrypted: boolean;
  decryptionFailed: boolean;
}

export function hasChatEncryptionSupport(): boolean {
  return (
    typeof globalThis !== 'undefined' &&
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.subtle !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  );
}

export function isEncryptedChatPayload(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.startsWith(ENCRYPTED_CHAT_PREFIX);
}

function readPassphraseMap(): Record<string, string> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(PASSPHRASE_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
  } catch {
    // Ignore malformed local storage
  }
  return {};
}

function writePassphraseMap(nextMap: Record<string, string>): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(PASSPHRASE_STORAGE_KEY, JSON.stringify(nextMap));
  } catch {
    // Ignore storage quota errors
  }
}

export function getConversationPassphrase(conversationId: number): string {
  const map = readPassphraseMap();
  return map[String(conversationId)] || '';
}

export function hasCustomConversationPassphrase(conversationId: number): boolean {
  return getConversationPassphrase(conversationId).length > 0;
}

export function setConversationPassphrase(conversationId: number, passphrase: string): void {
  const map = readPassphraseMap();
  const normalized = passphrase.trim();
  if (normalized) {
    map[String(conversationId)] = normalized;
  } else {
    delete map[String(conversationId)];
  }
  writePassphraseMap(map);
  keyRevision += 1;
  decryptedTextCache.clear();
}

export function clearConversationPassphrase(conversationId: number): void {
  setConversationPassphrase(conversationId, '');
}

export function clearAllConversationPassphrases(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(PASSPHRASE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  keyRevision += 1;
  decryptedTextCache.clear();
  derivedKeyCache.clear();
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getKeySeed(conversationId: number, customPassphrase: string): string {
  if (customPassphrase) {
    return `aetheradix-chat-custom-v1:${conversationId}:${customPassphrase}`;
  }
  return `aetheradix-chat-default-v1:conv:${conversationId}`;
}

async function getDerivedConversationKey(
  conversationId: number,
  customPassphrase: string
): Promise<CryptoKey> {
  const cacheKey = `${conversationId}:${customPassphrase}`;
  const existing = derivedKeyCache.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    const subtle = globalThis.crypto.subtle;
    const baseKey = await subtle.importKey(
      'raw',
      textEncoder.encode(getKeySeed(conversationId, customPassphrase)),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    const salt = textEncoder.encode(`aetheradix-erp-dm-salt-v1:${conversationId}`);
    return subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  })().catch((err) => {
    derivedKeyCache.delete(cacheKey);
    throw err;
  });

  derivedKeyCache.set(cacheKey, promise);
  return promise;
}

/**
 * Encrypts a plaintext chat message into `E2EE:v1:<iv>:<ciphertext>` using AES-256-GCM.
 */
export async function encryptChatMessage(
  plaintext: string,
  conversationId: number
): Promise<string> {
  if (!plaintext || isEncryptedChatPayload(plaintext) || !hasChatEncryptionSupport()) {
    return plaintext;
  }

  const customPassphrase = getConversationPassphrase(conversationId);
  const key = await getDerivedConversationKey(conversationId, customPassphrase);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const additionalData = textEncoder.encode(`dm:${conversationId}`);

  const cipherBuffer = await globalThis.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData,
    },
    key,
    textEncoder.encode(plaintext)
  );

  return `${ENCRYPTED_CHAT_PREFIX}${bytesToBase64(iv)}:${bytesToBase64(new Uint8Array(cipherBuffer))}`;
}

/**
 * Decrypts a chat message payload if it uses the `E2EE:v1:` format.
 * Legacy plaintext messages pass through untouched with `isEncrypted: false`.
 */
export async function decryptChatMessage(
  payload: string,
  conversationId: number
): Promise<DecryptedChatPayload> {
  if (!payload || !isEncryptedChatPayload(payload)) {
    return {
      text: payload,
      isEncrypted: false,
      decryptionFailed: false,
    };
  }

  if (!hasChatEncryptionSupport()) {
    return {
      text: '🔒 Encrypted message (HTTPS or localhost required)',
      isEncrypted: true,
      decryptionFailed: true,
    };
  }

  const cacheKey = `${conversationId}:${keyRevision}:${payload}`;
  const cached = decryptedTextCache.get(cacheKey);
  if (cached !== undefined) {
    return {
      text: cached,
      isEncrypted: true,
      decryptionFailed: false,
    };
  }

  const body = payload.slice(ENCRYPTED_CHAT_PREFIX.length);
  const colonIdx = body.indexOf(':');
  if (colonIdx <= 0 || colonIdx === body.length - 1) {
    return {
      text: '🔒 Encrypted message (invalid format)',
      isEncrypted: true,
      decryptionFailed: true,
    };
  }

  const ivB64 = body.slice(0, colonIdx);
  const cipherB64 = body.slice(colonIdx + 1);

  try {
    const iv = new Uint8Array(base64ToBytes(ivB64));
    const cipherBytes = new Uint8Array(base64ToBytes(cipherB64));
    const customPassphrase = getConversationPassphrase(conversationId);
    const key = await getDerivedConversationKey(conversationId, customPassphrase);
    const additionalData = textEncoder.encode(`dm:${conversationId}`);

    const plainBuffer = await globalThis.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData,
      },
      key,
      cipherBytes
    );

    const decoded = textDecoder.decode(plainBuffer);
    if (decryptedTextCache.size >= 500) {
      const oldestKey = decryptedTextCache.keys().next().value;
      if (oldestKey !== undefined) decryptedTextCache.delete(oldestKey);
    }
    decryptedTextCache.set(cacheKey, decoded);
    return {
      text: decoded,
      isEncrypted: true,
      decryptionFailed: false,
    };
  } catch {
    return {
      text: '🔒 Encrypted message (matching passphrase required)',
      isEncrypted: true,
      decryptionFailed: true,
    };
  }
}

export async function getConversationKeyFingerprint(conversationId: number): Promise<string> {
  if (!hasChatEncryptionSupport()) return 'UNAVAILABLE';
  const customPassphrase = getConversationPassphrase(conversationId);
  const seed = getKeySeed(conversationId, customPassphrase);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', textEncoder.encode(seed));
  const hex = Array.from(new Uint8Array(digest).slice(0, 6))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('');
  return `${hex.slice(0, 4)} • ${hex.slice(4, 8)} • ${hex.slice(8, 12)}`;
}

